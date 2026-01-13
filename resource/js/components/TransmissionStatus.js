/* ---------------------------------------------------------------------------------------- */
/*                              운행정보 송수신 현황 컴포넌트                               */
/* ---------------------------------------------------------------------------------------- */
import { getIconById } from "../utils/getIconById.js";

export default class TransmissionStatus {
    constructor($target) {
        this.title = '운행정보 <strong>송수신</strong> 현황';
        this.type = 'grid--type'
        this.$target = $target;
        // 레이아웃의 기준이 될 전체 기관 목록을 순서대로 정의.
        this.ALL_AGENCIES_ORDER = ['police', 'expressway', 'environment'];
    }

    /**
     * 개별 기관의 데이터 박스 HTML을 생성.
     * @param {object} agency - 기관 데이터 객체
     * @returns {string} 기관 박스 HTML 문자열
     */
    _createAgencyHTML(agency) {
        const formattedValue = agency.value !== null ? agency.value.toLocaleString() : '-';
        const statusClass = agency.status === '오류' ? 'error' : 'success';

        return `
            <div class="grid--type__item__content__number ${statusClass}">
                <div class="svg--wrapper" style="width:51px;height:51px;"> 
                    ${getIconById(agency.id)}
                </div>
                <p class="number">${formattedValue}</p>
                <span class="state">${agency.status}</span>
            </div>
        `;
    }
    
    /**
     * 레이아웃 유지를 위한 빈 박스 HTML을 생성.
     * @returns {string} 빈 박스 HTML 문자열
     */
    _createEmptyAgencyHTML() {
        return '<div class="grid--type__item__content__number empty"></div>';
    }

    /**
     * 하나의 메트릭(항목)에 대한 전체 HTML을 생성.
     * @param {object} data - 메트릭 데이터 객체
     * @returns {string} 메트릭 아이템 HTML 문자열
     */
    _createdataHTML(data) {
        // 전체 기관 목록을 순회하며 각 기관에 맞는 데이터를 찾는다.
        const agenciesHTML = this.ALL_AGENCIES_ORDER.map(agencyId => {
            const agencyData = data.agencies.find(a => a.id === agencyId);
            // 데이터가 있으면 데이터 박스를, 없으면 빈 박스를 생성.
            return agencyData 
                ? this._createAgencyHTML(agencyData) 
                : this._createEmptyAgencyHTML();
        }).join('');

        return `
            <div class="grid--type__item">
                <div class="grid--type__item__title">
                    <span>${data.label}</span>
                </div>
                <div class="grid--type__item__content">
                    ${agenciesHTML}
                </div>
            </div>
        `;
    }

    render(apiData) {
        if (!apiData || !apiData.data) {
            this.$target.innerHTML = `<div class="render--error">${this.title}데이터를 가져오는데 실패했습니다.</div>`;
            return;
        }

        const { lastUpdated, unit, data } = apiData;
        this.$target.classList.add(this.type)
        this.$target.innerHTML = `
            <div class="title">
                <h2>${this.title}</h2>
                <span>${lastUpdated} 기준 &#40;단위: ${unit}&#41;</span>
            </div>
            <div class="grid--type__content">
                ${data.map(data => this._createdataHTML(data)).join('')}
            </div>
        `;
    }
}
