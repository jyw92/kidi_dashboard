/* ------------------------------------------------------------------------------- */
/*                                  미가입자료 MA 슬라이더 컴포넌트                                  */
/* ------------------------------------------------------------------------------- */

export default class UnsubscribedStatsMA {
  /**
   * UninsuredStatsMF 컴포넌트의 생성자
   * @param {HTMLElement} $target - 컴포넌트가 렌더링될 DOM 요소
   */
  constructor($target) {
    this.$target = $target;
    this.apiData = null;
    this._observer = null;
    this.charts = {};
    this.swiperEl = null;

    this.swiperOptions = `
      slides-per-view="1"
      space-between="10" 
      centered-slides="true" 
      autoplay-delay="5000" 
      autoplay-disable-on-interaction="false"
      pagination="false" 
      pagination-clickable="true" 
    `;
  }

  _initChart(chartDom, data, index) {
    if (this.charts[index]) {
      this.charts[index].dispose();
    }
    const chart = echarts.init(chartDom, 'dark');
    const chartData = data.map((item) => ({ value: item.count, name: item.label }));
    const option = {
      backgroundColor: '#161B21',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: '3%', right: '4%', bottom: '2%', top: '15%', containLabel: true },
      xAxis: {
        type: 'category',
        data: data.map((item) => item.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisLabel: { show: false },
        splitLine: { show: false },
      },
      series: [
        {
          name: '값',
          type: 'bar',
          barWidth: '50%',
          data: chartData,
          itemStyle: {
            borderRadius: [5, 5, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#FFEB3B' },
              { offset: 1, color: '#FBC02D' },
            ]),
          },
          label: {
            show: true,
            position: 'top',
            formatter: function (params) {
              return params.value.toLocaleString();
            },
            color: '#fff',
            fontSize: 30,
            distance: 10,
          },
          emphasis: { focus: 'series' },
          markPoint: {
            symbol: 'none',
            data: chartData.map((item) => ({
              name: item.name,
              coord: [item.name, 0],
              label: {
                show: true,
                position: 'insideBottom',
                formatter: '{b}',
                color: '#fff',
                fontSize: 14,
                fontWeight: 'bold',
                textShadowColor: 'rgba(0, 0, 0, 0.5)',
                textShadowBlur: 5,
              },
            })),
          },
        },
      ],
    };
    chart.setOption(option);
    this.charts[index] = chart;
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

    this._observer.observe(parent, { attributes: true, attributeFilter: ['class'] });

    if (parent.classList.contains('swiper-slide-active')) {
      this._renderChartIfNeeded();
    }
  }

  _renderChartIfNeeded() {
    if (!this.apiData) return;
    const swiper = this.$target.querySelector('swiper-container');
    if (!swiper) return;

    const activeIndex = swiper.swiper.activeIndex;
    const activeSlideData = this.apiData[activeIndex];

    if (activeSlideData && !this.charts[activeIndex]) {
      const chartDom = this.$target.querySelector(`#unsubscribed-ma-chart-${activeIndex}`);
      if (chartDom) {
        this._initChart(chartDom, activeSlideData.data, activeIndex);
      }
    }
  }

  render(apiData) {
    this.apiData = apiData;

    if (!apiData || !Array.isArray(apiData) || apiData.length === 0) {
      this.$target.innerHTML = `<div class="render--error">미가입자료(MA) 현황 데이터를 가져오는데 실패했습니다.</div>`;
      return;
    }

    const slidesHtml = apiData
      .map((item, index) => {
        const { description, lastUpdated, total, change, changeType, unit, month } = item;
        const changeTypeText = changeType === 'increase' ? '증가' : '감소';
        const changeSymbol = changeType === 'increase' ? '▲' : '▼';
        const changePrefix = changeType === 'increase' ? '+' : '-';

        return `
          <swiper-slide>
            <div class="title">
              <h2>${description.replace(/\(.*\)/, '<strong>$&</strong>')}</h2>
              <span>${lastUpdated} &#40;단위: ${unit}&#41;</span>
            </div>
            <div class="dark--theme--type__content">
              <div class="dark--theme--type--title">
                <strong class="month--title">${month}</strong>
                <div class="sub--title">
                  <span class="number">${total.toLocaleString()}<em>${unit}</em></span>
                  <span class="${changeType}">${changeSymbol} 전월대비 ${changePrefix}${change.toLocaleString()} ${unit} ${changeTypeText}</span>
                </div>
              </div>
              <div class="dark--theme--chart" id="unsubscribed-ma-chart-${index}"></div>
            </div> 
          </swiper-slide>
        `;
      })
      .join('');

    this.$target.classList.add(this.type);
    this.$target.innerHTML = `
      <swiper-container class="sub--slide" ${this.swiperOptions}>
        ${slidesHtml}
      </swiper-container>
    `;

    this.swiperEl = this.$target.querySelector('swiper-container');
    this.swiperEl.addEventListener('swiperslidechange', (event) => {
      const [swiper] = event.detail;
      this._renderChartIfNeeded(swiper.activeIndex);
    });

    this.swiperEl.addEventListener('swiperinit', () => {
      this._renderChartIfNeeded(0);
    });

    this._observeSwiperActive();
  }
}