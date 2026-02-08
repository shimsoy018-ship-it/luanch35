/* API Module */
const API_KEY = 'b337fff3f7a344579f45e8a21409f58f';
const BASE_URL = 'https://open.neis.go.kr/hub';

async function fetchNeis(endpoint, params = {}) {
    const url = new URL(`${BASE_URL}/${endpoint}`);
    url.searchParams.append('KEY', API_KEY);
    url.searchParams.append('Type', 'json');

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.append(key, value);
    }

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Failed to fetch from NEIS API:', error);
        throw error;
    }
}

const api = {
    async searchSchool(schoolName) {
        if (!schoolName || schoolName.length < 2) return null;

        const data = await fetchNeis('schoolInfo', {
            SCHUL_NM: schoolName,
            pIndex: 1,
            pSize: 100
        });

        if (data.schoolInfo) {
            return data.schoolInfo[1].row;
        }
        return [];
    },

    async getDailyDiet(officeCode, schoolCode, date) {
        const data = await fetchNeis('mealServiceDietInfo', {
            ATPT_OFCDC_SC_CODE: officeCode,
            SD_SCHUL_CODE: schoolCode,
            MLSV_YMD: date
        });

        if (data.mealServiceDietInfo) {
            return data.mealServiceDietInfo[1].row;
        }
        return [];
    }
};

/* Allergy Settings Component */
const ALLERGIES = [
    { code: 1, name: '난류(달걀)' },
    { code: 2, name: '우유' },
    { code: 3, name: '메밀' },
    { code: 4, name: '땅콩' },
    { code: 5, name: '대두' },
    { code: 6, name: '밀' },
    { code: 7, name: '고등어' },
    { code: 8, name: '게' },
    { code: 9, name: '새우' },
    { code: 10, name: '돼지고기' },
    { code: 11, name: '복숭아' },
    { code: 12, name: '토마토' },
    { code: 13, name: '아황산류' },
    { code: 14, name: '호두' },
    { code: 15, name: '닭고기' },
    { code: 16, name: '쇠고기' },
    { code: 17, name: '오징어' },
    { code: 18, name: '조개류' },
    { code: 19, name: '잣' }
];

const ALLERGY_STORAGE_KEY = 'school_lunch_allergies';

class AllergySettings {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.selectedAllergies = this.loadSettings();
        this.render();
    }

    loadSettings() {
        const stored = localStorage.getItem(ALLERGY_STORAGE_KEY);
        try {
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            return [];
        }
    }

    saveSettings() {
        localStorage.setItem(ALLERGY_STORAGE_KEY, JSON.stringify(this.selectedAllergies));
        window.dispatchEvent(new CustomEvent('allergiesUpdated', { detail: this.selectedAllergies }));
    }

    toggleAllergy(code) {
        const index = this.selectedAllergies.indexOf(code);
        if (index === -1) {
            this.selectedAllergies.push(code);
        } else {
            this.selectedAllergies.splice(index, 1);
        }
        this.saveSettings();
    }

    render() {
        if (!this.container) return;
        this.container.innerHTML = `
            <div class="card">
                <h2 class="menu-title">알러지 설정</h2>
                <p style="margin-bottom: 1rem; color: var(--text-muted); font-size: 0.9rem;">
                    해당하는 알러지를 선택하시면 급식 메뉴에서 빨간색으로 표시됩니다.
                </p>
                <div class="allergy-grid">
                    ${ALLERGIES.map(allergy => `
                        <label class="allergy-option">
                            <input type="checkbox" 
                                value="${allergy.code}" 
                                ${this.selectedAllergies.includes(allergy.code) ? 'checked' : ''}>
                            <span>${allergy.name}</span>
                        </label>
                    `).join('')}
                </div>
            </div>
        `;

        this.container.querySelectorAll('input[type="checkbox"]').forEach(input => {
            input.addEventListener('change', (e) => {
                this.toggleAllergy(parseInt(e.target.value));
            });
        });
    }
}

/* School Search Component */
const SCHOOL_STORAGE_KEY = 'school_lunch_selected_school';

class SchoolSearch {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.selectedSchool = this.loadSchool();
        this.render();
    }

    loadSchool() {
        const stored = localStorage.getItem(SCHOOL_STORAGE_KEY);
        try {
            return stored ? JSON.parse(stored) : null;
        } catch (e) {
            console.error('Failed to parse school', e);
            return null;
        }
    }

    saveSchool(school) {
        this.selectedSchool = school;
        localStorage.setItem(SCHOOL_STORAGE_KEY, JSON.stringify(school));
        this.render();
        window.dispatchEvent(new CustomEvent('schoolSelected', { detail: school }));
    }

    async handleSearch(query) {
        const resultsContainer = this.container.querySelector('.school-results');
        if (!query || query.length < 2) {
            resultsContainer.innerHTML = '';
            return;
        }

        resultsContainer.innerHTML = '<li class="school-item">검색 중...</li>';

        try {
            const schools = await api.searchSchool(query);
            this.renderResults(schools);
        } catch (error) {
            console.error(error);
            resultsContainer.innerHTML = '<li class="school-item">검색 중 오류가 발생했습니다.</li>';
        }
    }

    renderResults(schools) {
        const resultsContainer = this.container.querySelector('.school-results');

        if (!schools || schools.length === 0) {
            resultsContainer.innerHTML = '<li class="school-item">검색 결과가 없습니다.</li>';
            return;
        }

        resultsContainer.innerHTML = schools.map(school => `
            <li class="school-item" data-school='${JSON.stringify(school).replace(/'/g, "&#39;")}'>
                <span class="school-name">${school.SCHUL_NM}</span>
                <span class="school-address">${school.ORG_RDNMA}</span>
            </li>
        `).join('');

        resultsContainer.querySelectorAll('.school-item').forEach(item => {
            item.addEventListener('click', () => {
                try {
                    const school = JSON.parse(item.dataset.school);
                    this.saveSchool(school);
                } catch (e) {
                    console.error("Error parsing school data", e);
                }
            });
        });
    }

    render() {
        if (!this.container) return;
        this.container.innerHTML = `
            <div class="card">
                <h2 class="menu-title">학교 검색</h2>
                ${this.selectedSchool ? `
                    <div style="margin-bottom: 1rem; padding: 0.75rem; background: #eff6ff; border-radius: 8px; border: 1px solid #bfdbfe;">
                        <span style="font-weight: 600; color: #1e40af;">선택된 학교:</span> ${this.selectedSchool.SCHUL_NM}
                        <button id="change-school-btn" style="float: right; font-size: 0.8rem; padding: 2px 6px; background: none; border: 1px solid #1e40af; color: #1e40af; border-radius: 4px; cursor: pointer;">변경</button>
                    </div>
                ` : ''}
                
                <div class="input-group" style="${this.selectedSchool ? 'display: none;' : ''}" id="search-group">
                    <input type="text" id="school-input" placeholder="학교 이름을 입력하세요 (예: 경기고)">
                </div>
                <ul class="school-results school-list"></ul>
            </div>
        `;

        if (this.selectedSchool) {
            const changeBtn = this.container.querySelector('#change-school-btn');
            if (changeBtn) {
                changeBtn.addEventListener('click', () => {
                    this.container.querySelector('#search-group').style.display = 'flex';
                    this.container.querySelector('.school-results').innerHTML = '';
                });
            }
        }

        const input = this.container.querySelector('#school-input');
        if (input) {
            let debounceTimer;
            input.addEventListener('input', (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    this.handleSearch(e.target.value);
                }, 500);
            });
        }
    }
}

/* Daily Menu Component */
class DailyMenu {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.selectedSchool = this.loadSchool();
        this.selectedDate = new Date().toISOString().split('T')[0];
        this.allergies = this.loadAllergies();

        this.render();
        this.fetchMenu();

        window.addEventListener('schoolSelected', (e) => {
            this.selectedSchool = e.detail;
            this.render();
            this.fetchMenu();
        });

        window.addEventListener('allergiesUpdated', (e) => {
            this.allergies = e.detail;
            this.fetchMenu();
        });
    }

    loadSchool() {
        const stored = localStorage.getItem(SCHOOL_STORAGE_KEY);
        try {
            return stored ? JSON.parse(stored) : null;
        } catch (e) {
            return null;
        }
    }

    loadAllergies() {
        const stored = localStorage.getItem(ALLERGY_STORAGE_KEY);
        try {
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            return [];
        }
    }

    async fetchMenu() {
        if (!this.selectedSchool) {
            this.renderMenu(null, '학교를 먼저 선택해주세요.');
            return;
        }

        const dateStr = this.selectedDate.replace(/-/g, '');

        try {
            const displayContainer = this.container.querySelector('.menu-list-container');
            if (displayContainer) displayContainer.innerHTML = '<p style="text-align: center; color: var(--text-muted);">메뉴 불러오는 중...</p>';

            const data = await api.getDailyDiet(
                this.selectedSchool.ATPT_OFCDC_SC_CODE,
                this.selectedSchool.SD_SCHUL_CODE,
                dateStr
            );

            this.renderMenu(data);
        } catch (error) {
            console.error(error);
            this.renderMenu(null, '메뉴 정보를 가져오는데 실패했습니다.');
        }
    }

    highlightAllergies(menuString) {
        let cleanMenu = menuString.replace(/<br\/>/g, '\n');
        const dishes = cleanMenu.split(/\n/);

        return dishes.map(dish => {
            const match = dish.match(/\(([\d.]+)\)/);
            let isAllergic = false;

            if (match) {
                const numbers = match[1].split('.').map(Number);
                isAllergic = numbers.some(num => this.allergies.includes(num));
            }

            return `<li class="menu-item ${isAllergic ? 'allergy-warning' : ''}">${dish}</li>`;
        }).join('');
    }

    renderMenu(data, message = null) {
        const listContainer = this.container.querySelector('.menu-list-container');
        if (!listContainer) return;

        if (message) {
            listContainer.innerHTML = `<p style="text-align: center; padding: 2rem; color: var(--text-muted);">${message}</p>`;
            return;
        }

        if (!data || data.length === 0) {
            listContainer.innerHTML = '<p style="text-align: center; padding: 2rem; color: var(--text-muted);">해당 날짜의 급식 정보가 없습니다.</p>';
            return;
        }

        listContainer.innerHTML = data.map(meal => `
            <div class="menu-card">
                <h3 class="menu-title">${meal.MMEAL_SC_NM}</h3>
                <ul class="menu-list">
                    ${this.highlightAllergies(meal.DDISH_NM)}
                </ul>
                <div style="margin-top: 1rem; text-align: right; font-size: 0.8rem; color: var(--text-muted);">
                    ${meal.CAL_INFO}
                </div>
            </div>
        `).join('');
    }

    render() {
        if (!this.container) return;
        this.container.innerHTML = `
            <div class="input-group">
                <input type="date" id="menu-date" value="${this.selectedDate}">
            </div>
            <div class="menu-list-container">
                <!-- Menu items will appear here -->
            </div>
        `;

        this.container.querySelector('#menu-date').addEventListener('change', (e) => {
            this.selectedDate = e.target.value;
            this.fetchMenu();
        });
    }
}

/* App Initialization */
document.addEventListener('DOMContentLoaded', () => {
    console.log("App Initializing...");
    try {
        const schoolSearch = new SchoolSearch('school-search-container');
        const dailyMenu = new DailyMenu('daily-menu-container');
        const allergySettings = new AllergySettings('allergy-settings-container');

        const tabs = document.querySelectorAll('.tab-btn');
        const panes = document.querySelectorAll('.tab-pane');

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                panes.forEach(p => p.classList.remove('active'));

                tab.classList.add('active');

                const targetId = tab.dataset.tab;
                const targetPane = document.getElementById(targetId);
                if (targetPane) {
                    targetPane.classList.add('active');
                }
            });
        });
    } catch (e) {
        console.error("Initialization Error:", e);
        const errorBox = document.getElementById('error-box');
        if (errorBox) {
            errorBox.style.display = 'block';
            errorBox.innerText += `Init Error: ${e.message}\n`;
        }
    }
});
