/* ------------------------------------------------------------------------------------------- */
/*                            지자체별 무보험운행 적발 현황 컴포넌트                           */
/* ------------------------------------------------------------------------------------------- */

export default class RegionalUninsuredDetections {
  /**
   * RegionalUninsuredDetections 컴포넌트의 생성자
   * @param {HTMLElement} $target - 컴포넌트가 렌더링될 DOM 요소
   */
  constructor($target) {
    this.title = '<strong>지자체별</strong> 무보험운행 적발 현황';
    this.type = 'default--type';
    this.$target = $target;
    this.chart = null; // ECharts 인스턴스를 저장할 변수
    this.targetId = '#regional-detections-chart';
  }

  /**
   * 테이블의 tbody에 들어갈 행(row)들을 동적으로 생성.
   * @param {Array} data - 지역별 데이터 배열
   * @returns {string} tbody의 HTML 문자열
   */
  _createTableRowsHTML(data) {
    return data
      .map(
        (row) => `
            <tr>
                <th>${row.region}</th>
                <td>${row.police.toLocaleString()}</td>
                <td>${row.environment.toLocaleString()}</td>
                <td>${row.expressway.toLocaleString()}</td>
                <td class="emphasis">${row.total.toLocaleString()}</td>
            </tr>
        `
      )
      .join('');
  }

  /**
   * 테이블의 tfoot에 들어갈 합계 행을 동적으로 생성.
   * @param {Array} data - 지역별 데이터 배열
   * @returns {string} tfoot의 HTML 문자열
   */
  _createTableFooterHTML(data) {
    const totals = data.reduce(
      (acc, current) => {
        acc.police += current.police;
        acc.environment += current.environment;
        acc.expressway += current.expressway;
        acc.total += current.total;
        return acc;
      },
      {police: 0, environment: 0, expressway: 0, total: 0}
    );

    return `
            <tfoot>
                <tr>
                    <th class="emphasis">합계</th>
                    <td class="emphasis">${totals.police.toLocaleString()}</td>
                    <td class="emphasis">${totals.environment.toLocaleString()}</td>
                    <td class="emphasis">${totals.expressway.toLocaleString()}</td>
                    <td class="emphasis strong">${totals.total.toLocaleString()}</td>
                </tr>
            </tfoot>
        `;
  }

  /**
   * ECharts 인스턴스를 초기화하고 누적 막대 차트를 렌더링.
   * @param {HTMLElement} chartDom - 차트가 그려질 DOM 요소
   * @param {Array} data - 차트를 그릴 데이터 배열
   */
  _initChart(chartDom, data) {
    if (this.chart) {
      this.chart.dispose();
    }
    this.chart = echarts.init(chartDom);

    const option = {
      tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}},
      legend: {show: false},
      grid: {top: '10%', right: '5%', bottom: '10%', left: '10%'},
      xAxis: {
        type: 'category',
        data: data.map((item) => item.region),
        axisLabel: {
          interval: 0, // 모든 라벨 표시
          rotate: 45, // 라벨 45도 회전
        },
      },
      yAxis: {type: 'value'},
      series: [
        {
          name: '경찰청',
          type: 'bar',
          stack: 'total', // 'total' 그룹으로 누적
          emphasis: {focus: 'series'},
          data: data.map((item) => item.police),
          itemStyle: {color: '#003478'},
          barWidth: 15, // 막대 굵기 설정
        },
        {
          name: '한국환경공단',
          type: 'bar',
          stack: 'total',
          emphasis: {focus: 'series'},
          data: data.map((item) => item.environment),
          itemStyle: {color: '#ABBF3F'},
          barWidth: 15, // 막대 굵기 설정
        },
        {
          name: '한국도로공사',
          type: 'bar',
          stack: 'total',
          emphasis: {focus: 'series'},
          data: data.map((item) => item.expressway),
          itemStyle: {color: '#0071CE', borderRadius: [50, 50, 0, 0]},
          barWidth: 15, // 막대 굵기 설정
        },
      ],
    };
    this.chart.setOption(option);
  }

  _observeSwiperActive() {
    if (this._observer) return;
    const parent = this.$target.parentElement;
    if (!parent) return;
    this._observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (
          mutation.type === 'attributes' &&
          mutation.attributeName === 'class' &&
          parent.classList.contains('swiper-slide-active')
        ) {
          this._renderChartIfNeeded();
        }
      });
    });
    this._observer.observe(parent, {attributes: true, attributeFilter: ['class']});
    // 최초에도 active면 바로 렌더
    if (parent.classList.contains('swiper-slide-active')) {
      this._renderChartIfNeeded();
    }
  }

  _renderChartIfNeeded() {
    if (!this.apiData) return;
    const chartDom = this.$target.querySelector(this.targetId);
    if (chartDom && !chartDom.dataset.rendered) {
      this._initChart(chartDom, this.apiData.data);
      chartDom.dataset.rendered = '1';
    }
  }

  resizeChart() {
    if (this.chart) {
      this.chart.resize();

      if (this.chartData) {
        const chartDom = this.$target.querySelector(this.targetId);
        if (chartDom && chartDom.offsetWidth > 0 && chartDom.offsetHeight > 0) {
          this._initChart(chartDom, this.chartData);
        }
      }
    }
  }

  /**
   * 테이블 컨테이너의 자동 스크롤 기능을 초기화하고 제어.
   * @param {HTMLElement} tableContainer - 스크롤을 적용할 테이블 컨테이너 요소
   */
  _initTableAutoScroll(tableContainer) {
    // 기존 인터벌이 있다면 확실히 제거
    if (this.scrollInterval) {
      clearInterval(this.scrollInterval);
    }

    // 테이블 내용이 컨테이너보다 작으면 스크롤하지 않음
    if (tableContainer.scrollHeight <= tableContainer.clientHeight) {
      return;
    }

    const scrollSpeed = 1;
    const scrollDelay = 50;
    const pauseDelay = 2000;

    const scrollLogic = () => {
      // 마우스가 올라가 있으면 스크롤하지 않음
      if (this.isMouseOver) return;

      tableContainer.scrollTop += scrollSpeed;

      // 스크롤이 끝에 도달했는지 확인
      if (tableContainer.scrollTop >= tableContainer.scrollHeight - tableContainer.clientHeight) {
        clearInterval(this.scrollInterval); // 스크롤 멈춤
        // 잠시 후 맨 위로 이동하고 다시 시작
        setTimeout(() => {
          tableContainer.scrollTop = 0;
          this.scrollInterval = setInterval(scrollLogic, scrollDelay);
        }, pauseDelay);
      }
    };

    // 스크롤 시작
    this.scrollInterval = setInterval(scrollLogic, scrollDelay);

    // 이벤트 리스너는 한 번만 등록되도록 관리
    tableContainer.onmouseenter = () => {
      this.isMouseOver = true;
    };
    tableContainer.onmouseleave = () => {
      this.isMouseOver = false;
    };
  }

  /**
   * API 데이터를 기반으로 컴포넌트의 전체 UI를 렌더링.
   * @param {object} apiData - API로부터 받아온 데이터 객체
   */
  render(apiData) {
    this.apiData = apiData;
    if (!apiData || !apiData.data) {
      this.$target.innerHTML = `<div class="render--error">${this.title.replace(
        /<strong>|<\/strong>/g,
        ''
      )} 데이터를 가져오는데 실패했습니다.</div>`;
      return;
    }

    const {lastUpdated, unit, data} = apiData;
    // swiper-slide가 비활성화(fade out)되면 차트도 삭제
    const parent = this.$target.parentElement;
    if (parent) {
      const removeChart = () => {
        const chartDom = this.$target.querySelector(this.targetId);
        if (chartDom) {
          chartDom.innerHTML = '';
          chartDom.dataset.rendered = '';
        }
        if (this.chart) {
          this.chart.dispose();
          this.chart = null;
        }
      };
      // 기존 observer 해제
      if (this._fadeObserver) {
        this._fadeObserver.disconnect();
      }
      this._fadeObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (
            mutation.type === 'attributes' &&
            mutation.attributeName === 'class' &&
            !parent.classList.contains('swiper-slide-active')
          ) {
            removeChart();
          }
        });
      });
      this._fadeObserver.observe(parent, {attributes: true, attributeFilter: ['class']});
    }
    this.$target.classList.add(this.type);
    this.$target.innerHTML = `
            <div class="title">
                <h2>${this.title}</h2>
                <span>${lastUpdated} 기준 &#40;단위: ${unit}&#41;</span>
            </div>
            <div class="default--type__content">
                <div class="default--type__chart" id="regional-detections-chart"></div>
                <div class="default--type__table">
                    <table class="data-table">
                        <caption>지자체별 무보험운행 적발 현황</caption>
                        <thead>
                            <tr>
                                <th>지역</th>
                                <th><div class="flex-center"><span class="legend-icon police"></span>경찰청</div></th>
                                <th><div class="flex-center"><span class="legend-icon keco"></span>한국환경공단</div></th>
                                <th><div class="flex-center"><span class="legend-icon ex"></span>한국도로공사</div></th>
                                <th class="emphasis">합계</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${this._createTableRowsHTML(data)}
                        </tbody>
                        ${this._createTableFooterHTML(data)}
                    </table>
                </div>
            </div>
        `;

    this._observeSwiperActive();
    const tableContainer = this.$target.querySelector('.default--type__table');
    if (tableContainer) {
      this._initTableAutoScroll(tableContainer);
    }
  }
}
