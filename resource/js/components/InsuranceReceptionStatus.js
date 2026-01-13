/* ---------------------------------------------------------------------------------------- */
/*                              보험사별 자료 접수현황 컴포넌트                             */
/* ---------------------------------------------------------------------------------------- */

export default class InsuranceReceptionStatus {
    /**
     * InsuranceReceptionStatus 컴포넌트의 생성자
     * @param {HTMLElement} $target - 컴포넌트가 렌더링될 DOM 요소
     */
    constructor($target) {
        this.title = '<strong>보험사별</strong> 자료 접수 현황';
        this.type = 'grid--type';
        this.$target = $target;
        // 각 섹션(탭)은 최대 2개의 카드를 가집니다.
        this.MAX_CARDS_PER_SECTION = 2;
    }

    /**
     * 개별 통계 항목(자료수신, 정상, 오류)의 리스트 아이템 HTML을 생성.
     * @param {object} stat - 통계 데이터 객체 { name, value, status? }
     * @returns {string} <li> HTML 문자열
     */
    _createStatItemHTML(stat) {
        const errorClass = stat.status === '오류' || (stat.name === '오류' && stat.value > 0) ? 'error' : '';
        const opacityStyle = stat.name === '오류' && stat.value === 0 ? 'opacity: 0.5;' : '';

        return `
            <li class="${errorClass}" style="${opacityStyle}">
                <p class="number">${stat.value.toLocaleString()}</p>
                <span class="state">${stat.name}</span>
            </li>
        `;
    }

    /**
     * 하나의 데이터 카드(예: '계약', '계약이력')에 대한 HTML을 생성.
     * @param {object} card - 카드 데이터 객체
     * @returns {string} 카드(<div...>)의 HTML 문자열
     */
    _createCardHTML(card) {
        return `
            <div class="grid--type__item__content__number flex--top">
                <div class="grid--type__item__content__number--header">${card.label}</div>
                <ul class="grid--type__item__content__number--list">
                    ${card.stats.map(stat => this._createStatItemHTML(stat)).join('')}
                </ul>
            </div>
        `;
    }

    /**
     * 레이아웃 유지를 위한 빈 카드 HTML을 생성.
     * @returns {string} 빈 카드 HTML 문자열
     */
    _createEmptyCardHTML() {
        return '<div class="grid--type__item__content__number empty"></div>';
    }

    /**
     * 하나의 섹션(예: '계약' 섹션)에 대한 전체 HTML을 생성.
     * @param {object} sectionData - 섹션 데이터 객체
     * @returns {string} 섹션(<div class="grid--type__item">)의 HTML 문자열
     */
    _createSectionHTML(sectionData) {
        let cardsHTML = '';
        // 최대 카드 개수(2개)만큼 반복.
        for (let i = 0; i < this.MAX_CARDS_PER_SECTION; i++) {
            if (sectionData.cards[i]) {
                // 데이터가 있으면 카드 HTML을 생성.
                cardsHTML += this._createCardHTML(sectionData.cards[i]);
            } else {
                // 데이터가 없으면 빈 카드 HTML을 생성.
                cardsHTML += this._createEmptyCardHTML();
            }
        }

        return `
            <div class="grid--type__item">
                <div class="grid--type__item__title">
                    <span>${sectionData.label}</span>
                </div>
                <div class="grid--type__item__content">
                    ${cardsHTML}
                </div>
            </div>
        `;
    }

    /**
     * API 데이터를 기반으로 컴포넌트의 전체 UI를 렌더링.
     * @param {object} apiData - API로부터 받아온 데이터 객체
     */
    render(apiData) {
        if (!apiData || !apiData.data) {
            this.$target.innerHTML = `<div class="render--error">보험사별 자료 접수 현황 데이터를 가져오는데 실패했습니다.</div>`;
            return;
        }

        const { lastUpdated, unit, data } = apiData;
        this.$target.classList.add(this.type);
        
        this.$target.innerHTML = `
            <div class="title">
                <h2>${this.title}</h2>
                <span>${lastUpdated} 기준 &#40;단위: ${unit}&#41;</span>
            </div>
            <div class="grid--type__content" style="--index:2;">
                ${data.map(section => this._createSectionHTML(section)).join('')}
            </div>
        `;
    }
}
