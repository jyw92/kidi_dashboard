/* --------------------------------------------------------------------------------------- */
/*                             무보험운행자료(MF) 현황 컴포넌트                            */
/* --------------------------------------------------------------------------------------- */

export default class UninsuredStatsMF {
  /**
   * UninsuredStatsMF 컴포넌트의 생성자
   * @param {HTMLElement} $target - 컴포넌트가 렌더링될 DOM 요소
   */
  constructor($target) {
    this.title = '무보험운행자료 <strong>MF</strong>';
    this.type = 'dark--theme--type';
    this.$target = $target;
    this.chart = null; // ECharts 인스턴스를 저장할 변수
    this.apiData = null;
    this._observer = null;
    this.targetId = '#uninsured-mf-chart'
  }

  /**
   * ECharts 인스턴스를 초기화하고 막대 차트를 렌더링.
   * @param {HTMLElement} chartDom - 차트가 그려질 DOM 요소
   * @param {Array} data - 차트를 그릴 데이터 배열
   */

  _barImageSelector(id) {
    const iconMap = {
      police: 'ico_police.svg',
      expressway: 'ico_ex.svg',
      environment: 'ico_keco.svg',
    };
    return iconMap[id] || '';
  }

  _initChart(chartDom, data) {
    if (this.chart) {
      this.chart.dispose();
    }
    this.chart = echarts.init(chartDom, 'dark');

    const option = {
      backgroundColor: '#161B21',
      tooltip: {trigger: 'axis', axisPointer: {type: 'shadow'}},
      grid: {left: '3%', right: '4%', bottom: '2%', top: '15%', containLabel: true},
      xAxis: {
        type: 'category',
        data: data.map((item) => item.name), // '경찰청', '도로공사' 등
        axisLine: {show: false},
        axisTick: {show: false},
        axisLabel: {show: false},
      },
      yAxis: {
        type: 'value',
        axisLine: {show: false},
        axisLabel: {show: false},
        splitLine: {show: false},
      },
      series: [
        {
          name: '값',
          type: 'bar',
          barWidth: '50%',
          data: data.map((item) => ({
            value: item.value,
            itemStyle: {color: item.color}, // JSON 데이터에 정의된 색상 사용
          })),
          itemStyle: {borderRadius: [5, 5, 0, 0]},
          label: {
            show: true,
            position: 'top',
            formatter: function(params) {
                // params.value는 현재 막대의 숫자 값입니다.
                // toLocaleString()을 사용하여 천 단위 콤마를 추가합니다.
                return params.value.toLocaleString();
            },
            color: '#fff',
            fontSize: 30,
            distance: 10,
          },
          markPoint: {
            symbolSize: 40,
            data: data.map((item) => ({
              name: item.name,
              coord: [item.name, item.value * 0.5], // 막대 중간에 아이콘 위치
              symbol: `image:///resource/images/${this._barImageSelector(item.id)}`, // 동적 아이콘 경로
            })),
          },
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

  /**
   * API 데이터를 기반으로 컴포넌트의 전체 UI를 렌더링.
   * @param {object} apiData - API로부터 받아온 데이터 객체
   */
  render(apiData) {
    this.apiData = apiData;
    if (!apiData || !apiData.data) {
      this.$target.innerHTML = `<div class="render--error">무보험운행자료(MF) 현황 데이터를 가져오는데 실패했습니다.</div>`;
      return;
    }

    const {lastUpdated, total, change, changeType, unit, data} = apiData;
    const changeTypeText = changeType === 'increase' ? '증가' : '감소';
    const changeSymbol = changeType === 'increase' ? '▲' : '▼';
    const changePrefix = changeType === 'increase' ? '+' : '-';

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
                <span>${lastUpdated} &#40;단위: ${unit}&#41;</span>
            </div>
            <div class="dark--theme--type__content">
                <div class="dark--theme--type--title">
                    <div class="sub--title">
                        <span class="number">${total.toLocaleString()}<em>${unit}</em></span>
                        <span class="${changeType}">${changeSymbol} 전월대비 ${changePrefix}${change.toLocaleString()} ${unit} ${changeTypeText}</span>
                    </div>
                </div>
                <div class="dark--theme--chart" id="uninsured-mf-chart"></div>
            </div>
        `;

     this._observeSwiperActive();
  }
}
