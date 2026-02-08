const API_KEY = 'b337fff3f7a344579f45e8a21409f58f';
const BASE_URL = 'https://open.neis.go.kr/hub';

/**
 * Fetch data from NEIS API
 * @param {string} endpoint 
 * @param {object} params 
 */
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

export const api = {
    /**
     * Search for schools by name
     * @param {string} schoolName 
     */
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

    /**
     * Get daily diet info
     * @param {string} officeCode (ATPT_OFCDC_SC_CODE)
     * @param {string} schoolCode (SD_SCHUL_CODE)
     * @param {string} date (YYYYMMDD)
     */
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
