import { icons } from './Icons.js';

/**
 * 기관 ID에 맞는 아이콘 SVG 문자열을 반환합니다.
 * @param {string} id - 기관 ID ('police', 'expressway', 'environment')
 * @returns {string} SVG 아이콘 HTML 문자열
 */
export function getIconById(id) {
    const iconMap = {
        police: icons.ico_police,
        expressway: icons.ico_expressway,
        environment: icons.ico_environment,
    };
    return iconMap[id] || '';
}