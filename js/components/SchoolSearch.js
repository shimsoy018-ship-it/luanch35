import { api } from '../api.js';

const STORAGE_KEY = 'school_lunch_selected_school';

export class SchoolSearch {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.selectedSchool = this.loadSchool();
        this.render();
    }

    loadSchool() {
        const stored = localStorage.getItem(STORAGE_KEY);
        try {
            return stored ? JSON.parse(stored) : null;
        } catch (e) {
            console.error('Failed to parse school', e);
            return null;
        }
    }

    saveSchool(school) {
        this.selectedSchool = school;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(school));
        this.render(); // Re-render to show selected state

        // Dispatch event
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
            <li class="school-item" data-school='${JSON.stringify(school)}'>
                <span class="school-name">${school.SCHUL_NM}</span>
                <span class="school-address">${school.ORG_RDNMA}</span>
            </li>
        `).join('');

        resultsContainer.querySelectorAll('.school-item').forEach(item => {
            item.addEventListener('click', () => {
                const school = JSON.parse(item.dataset.school);
                this.saveSchool(school);
            });
        });
    }

    render() {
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
            this.container.querySelector('#change-school-btn').addEventListener('click', () => {
                this.container.querySelector('#search-group').style.display = 'flex';
                this.container.querySelector('.school-results').innerHTML = '';
            });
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
