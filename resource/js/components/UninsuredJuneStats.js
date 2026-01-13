/* ---------------------------------------------------------------------------------------- */
/*                             n월 무보험운행정보 현황 컴포넌트                             */
/* ---------------------------------------------------------------------------------------- */
import { getIconById } from "../utils/getIconById.js";

export default class UninsuredJuneStats {

    /**
     * UninsuredJuneStats 컴포넌트의 생성자
     * @param {HTMLElement} $target - 컴포넌트가 렌더링될 DOM 요소
     */
    constructor($target) {
        this.title = '무보험운행정보';
        this.type = 'map--type'
        this.$target = $target;
    }

    /**
     * 기관 ID에 맞는 배경색 그라데이션 스타일을 반환.
     * @param {string} id - 기관 ID ('police', 'expressway', 'environment')
     * @returns {string} CSS background 스타일 문자열
     */

    _colorSelector(id) {
        const bgColor = {
            police: "background: linear-gradient(180deg, #003478 20%, #002658 80%);",
            expressway: "background: linear-gradient(180deg, #0071CE 7%, #0063B4 93%);",
            environment: "background: linear-gradient(180deg, #C3D94E 13%, #ABBF3F 87%);",
        };
        return bgColor[id] || '';
    }
    
    /**
     * API 데이터를 기반으로 컴포넌트의 UI를 렌더링.
     * @param {object} apiData - API로부터 받아온 데이터 객체
     */
    render(apiData){
        if (!apiData || !apiData.data) {
            this.$target.innerHTML = `<div class="render--error">${this.title}데이터를 가져오는데 실패했습니다.</div>`;
            return;
        }

        const { lastUpdated, unit, data, month } = apiData;
        
        // 데이터를 렌더링하기 전에 'value' 값을 기준으로 내림차순 정렬.
        // 원본 배열을 변경하지 않기 위해 스프레드 연산자(...)로 복사본을 만든다.
        const sortedData = [...data].sort((a, b) => b.value - a.value);
        this.$target.classList.add(this.type)
        this.$target.innerHTML = `
            <div class="title">
                <h2><strong>${month}</strong> ${this.title}</h2>
                <span>${lastUpdated} 기준 &#40;단위: ${unit}&#41;</span>
            </div>
            <div class="map--type__content">
                ${
                    // 정렬된 데이터를 기반으로 map을 실행.
                    sortedData.map((item, index) => {
                        return `
                            <div class="map--type__item" style="order: ${index}; ${this._colorSelector(item.id)}">
                                <div class="svg--wrapper" style="width:100px;height:100px;">
                                    ${getIconById(item.id)}
                                </div>
                                <p class="number">${item.value.toLocaleString()}</p>
                            </div>
                        `
                    }).join('')
                }
            </div>
        `
    }
}
