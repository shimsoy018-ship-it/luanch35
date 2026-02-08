import { api } from '../api.js';

export class DailyMenu {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.selectedSchool = this.loadSchool();
        this.selectedDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        this.allergies = this.loadAllergies();

        this.render();
        this.fetchMenu();

        // Listen for updates
        window.addEventListener('schoolSelected', (e) => {
            this.selectedSchool = e.detail;
            this.render(); // Re-render to show/hide empty state
            this.fetchMenu();
        });

        window.addEventListener('allergiesUpdated', (e) => {
            this.allergies = e.detail;
            this.fetchMenu(); // Re-fetch/Re-render with new highlights
        });
    }

    loadSchool() {
        const stored = localStorage.getItem('school_lunch_selected_school');
        try {
            return stored ? JSON.parse(stored) : null;
        } catch (e) {
            return null;
        }
    }

    loadAllergies() {
        const stored = localStorage.getItem('school_lunch_allergies');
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

        const dateStr = this.selectedDate.replace(/-/g, ''); // YYYYMMDD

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
        // Example menuString: "Rice(1.2) Soup(5.6)"
        // We need to parse matching (numbers)

        // Remove simple HTML tags potentially returned by API
        let cleanMenu = menuString.replace(/<br\/>/g, '\n');

        // Split by lines or just process the whole string
        // The NEIS API usually returns dishes separated by <br/> which we replaced with \n
        const dishes = cleanMenu.split(/\n/);

        return dishes.map(dish => {
            // Check for allergy numbers in parentheses e.g. (1.2.13)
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

        // Usually returns one object for lunch, but could be breakfast/dinner too. 
        // We'll map all of them.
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
