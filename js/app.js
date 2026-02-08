import { SchoolSearch } from './components/SchoolSearch.js';
import { DailyMenu } from './components/DailyMenu.js';
import { AllergySettings } from './components/AllergySettings.js';

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Components
    const schoolSearch = new SchoolSearch('school-search-container');
    const dailyMenu = new DailyMenu('daily-menu-container');
    const allergySettings = new AllergySettings('allergy-settings-container');

    // Tab Logic
    const tabs = document.querySelectorAll('.tab-btn');
    const panes = document.querySelectorAll('.tab-pane');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove active class from all tabs
            tabs.forEach(t => t.classList.remove('active'));
            panes.forEach(p => p.classList.remove('active'));

            // Add active class to clicked tab
            tab.classList.add('active');

            // Show corresponding pane
            const targetId = tab.dataset.tab;
            const targetPane = document.getElementById(targetId);
            if (targetPane) {
                targetPane.classList.add('active');
            }
        });
    });
});
