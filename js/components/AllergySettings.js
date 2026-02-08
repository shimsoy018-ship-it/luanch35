export const ALLERGIES = [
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

const STORAGE_KEY = 'school_lunch_allergies';

export class AllergySettings {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.selectedAllergies = this.loadSettings();
        this.render();
    }

    loadSettings() {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : [];
    }

    saveSettings() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.selectedAllergies));
        // Dispatch event so other components can react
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

    getSelectedAllergies() {
        return this.selectedAllergies;
    }
}
