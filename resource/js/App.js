// 운행정보 송수신 현황 컴포넌트
import TransmissionStatus from './components/TransmissionStatus.js';
// n월 무보험운행정보 현황 컴포넌트
import UninsuredJuneStats from './components/UninsuredJuneStats.js';
// n주차 운행정보 집적 현황 컴포넌트
import WeeklyCollectionTrend from './components/WeeklyCollectionTrend.js';
// 보험사별 자료 접수현황 컴포넌트
import InsuranceReceptionStatus from './components/InsuranceReceptionStatus.js';
// 미가입자료(MA) 현황 컴포넌트
import UnsubscribedStatsMA from './components/UnsubscribedStatsMA.js';
// 무보험운행자료(MF) 현황 컴포넌트
import UninsuredStatsMF from './components/UninsuredStatsMF.js';
// 연간 무보험운행정보 집적 현황 컴포넌트
import YearlyUninsuredTrend from './components/YearlyUninsuredTrend.js';
// 지자체별 무보험운행 적발 현황 컴포넌트
import RegionalUninsuredDetections from './components/RegionalUninsuredDetections.js';

export default class App {
  // 생성자에서 $app을 매개변수로 받도록 수정
  constructor($app) {
    this.$app = $app;
    this.dashboardTitles = ['차량 운행정보 집적현황', '자동차 의무보험 자료처리 현황', '무보험운행 현황'];
    this.apiEndpoints = [
      'transmissionStatus',
      'uninsuredJuneStats',
      'weeklyCollectionTrend',
      'insuranceReceptionStatus',
      'unsubscribedStatsMA',
      'uninsuredStatsMF',
      'yearlyUninsuredTrend',
      'regionalUninsuredDetections',
    ];
    this.swiperOptions = `
      class="mySwiper no-swiping" 
      pagination="true" 
      pagination-clickable="true" 
      navigation="false"
      space-between="30" 
      centered-slides="true" 
      autoplay-delay="20000" 
      autoplay-disable-on-interaction="false"
      effect="fade" 
      no-swiping-class="no-swiping"
    `;

    // --- 설정(Configuration) ---
    // 데이터 갱신 주기 설정 (단위: ms). 300000ms = 5분
    // 0으로 설정하면 자동 갱신을 사용하지 않음.
    this.DATA_REFRESH_INTERVAL = 300000;

    // --- 설정 끝 ---


    // localStorage에 사용할 키를 상수로 정의.
    this.SWIPER_STATE_KEY = 'swiperAutoplayState';

    this.renderLayout();
    this.initDOM();
    this.initComponents();
    this.initClock();
    this.initSwiper();
    this.fetchAllData(); // 최초 데이터 로딩
    this.initDataRefresh(); // 데이터 자동 갱신 시작
    this.initSwiperControls();
  }

  renderLayout() {
    this.$app.innerHTML = `
      <header id="header">
        <h1>${this.dashboardTitles[0]}</h1>
        <div id="date"></div>
      </header>
      <swiper-container ${this.swiperOptions}>
        <swiper-slide class="dashboard--item" id="dashboard--item01">
          <div class="box--item"></div>
          <div class="box--item"></div>
          <div class="box--item"></div>
        </swiper-slide>
        <swiper-slide class="dashboard--item" id="dashboard--item02">
          <div class="box--item"></div>
          <div class="box--item"></div>
          <div class="box--item"></div>
        </swiper-slide>
        <swiper-slide class="dashboard--item" id="dashboard--item03" style="--index:2;">
          <div class="box--item"></div>
          <div class="box--item"></div>
        </swiper-slide>
      </swiper-container>
      <div class="swiper--options" style="position:absolute;bottom:0px;right:10%;display:flex;z-index:1000;gap:10px;">
        <button type="button" id="play-icon" style="display:none;">재생</button>
        <button type="button" id="pause-icon">정지</button>
      </div>
    `;
  }

  // 동적으로 생성된 주요 DOM 요소를 클래스 속성으로 저장
  initDOM() {
    this.$headerTitle = this.$app.querySelector('#header h1');
    this.$headerDate = this.$app.querySelector('#header #date');
    this.swiperEl = this.$app.querySelector('.mySwiper');
    // 정지, 재생버튼
    this.$playIcon = this.$app.querySelector('#play-icon');
    this.$pauseIcon = this.$app.querySelector('#pause-icon');
  }

  // initClock() {
  //       const updateClock = () => {
  //           const now = new Date();
  //           const year = now.getFullYear();
  //           const month = String(now.getMonth() + 1).padStart(2, '0');
  //           const day = String(now.getDate()).padStart(2, '0');
  //           const hours = String(now.getHours()).padStart(2, '0');
  //           const minutes = String(now.getMinutes()).padStart(2, '0');
  //           this.$headerDate.textContent = `${year}-${month}-${day} ${hours}:${minutes}`;
  //       };
  //       updateClock();
  //       setInterval(updateClock, 1000);
  //   }

  initClock() {
    const updateClock = () => {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      this.$headerDate.textContent = `${year}-${month}-${day} ${hours}:${minutes}`;
    };
    updateClock();
    const now = new Date();
    const secondsRemaining = 60 - now.getSeconds();
    const msUntilNextMinute = secondsRemaining * 1000;
    setTimeout(() => {
      updateClock();
      setInterval(updateClock, 60000);
    }, msUntilNextMinute);
  }

  initSwiper() {
    this.swiperEl.addEventListener('slidechangetransitionend', (event) => {
      const [swiper] = event.detail;
      this.handleSlideChange(swiper.realIndex);
    });

    // ✨ 페이지 로드 시 localStorage의 상태를 적용하는 함수를 호출.
    // Swiper 인스턴스가 생성된 후 실행되도록 약간의 지연.
    setTimeout(() => {
      this.applyInitialSwiperState();
    }, 100);
  }

  /**
   * [추가된 메서드] 페이지 로드 시 localStorage에 저장된 Swiper 상태를 적용.
   */
  applyInitialSwiperState() {
    const savedState = localStorage.getItem(this.SWIPER_STATE_KEY);
    const swiper = this.swiperEl.swiper;

    // 저장된 상태가 'paused'일 경우에만 자동재생을 멈춥니다.
    if (swiper && savedState === 'paused') {
      swiper.autoplay.stop();
      // 버튼 UI도 상태에 맞게 업데이트합니다.
      this.$pauseIcon.style.display = 'none';
      this.$playIcon.style.display = 'block';
    }
  }

  /**
   * ✨ 스와이퍼 컨트롤 버튼 로직에 localStorage 저장을 추가합니다.
   */
  initSwiperControls() {
    if (!this.swiperEl || !this.$playIcon || !this.$pauseIcon) {
      console.error('Swiper control buttons not found!');
      return;
    }

    const swiper = this.swiperEl.swiper;

    this.$pauseIcon.addEventListener('click', () => {
      if (swiper && swiper.autoplay) {
        swiper.autoplay.stop();
        this.$pauseIcon.style.display = 'none';
        this.$playIcon.style.display = 'block';
        // ✨ 'paused' 상태를 localStorage에 저장.
        localStorage.setItem(this.SWIPER_STATE_KEY, 'paused');
      }
    });

    this.$playIcon.addEventListener('click', () => {
      if (swiper && swiper.autoplay) {
        swiper.autoplay.start();
        this.$pauseIcon.style.display = 'block';
        this.$playIcon.style.display = 'none';
        // ✨ 'playing' 상태를 localStorage에 저장.
        localStorage.setItem(this.SWIPER_STATE_KEY, 'playing');
      }
    });
  }

  /**
   * Swiper 슬라이드 변경이 완료된 후 처리할 로직을 담당합니다.
   * @param {number} index - 현재 활성화된 슬라이드의 인덱스 (0, 1, 2)
   */
  handleSlideChange(index) {
    // 1. 헤더 제목 업데이트
    this.updateHeaderTitle(index);

    // 2. 현재 슬라이드의 차트들을 다시 그려 애니메이션 효과를 줍니다.
    const chartComponentsMap = {
      0: ['weeklyCollectionTrend'],
      1: ['unsubscribedStatsMA', 'uninsuredStatsMF'],
      2: ['yearlyUninsuredTrend', 'regionalUninsuredDetections'],
    };

    const componentsToRerender = chartComponentsMap[index] || [];
    componentsToRerender.forEach((compName) => {
      const component = this.components[compName];
      if (component && typeof component.rerenderChart === 'function') {
        component.rerenderChart();
      }
    });
  }

  // Swiper 슬라이드가 변경될 때 헤더 제목을 업데이트.
  updateHeaderTitle(index) {
    this.$headerTitle.textContent = this.dashboardTitles[index];
  }

  // 특정 슬라이드의 차트들을 리사이즈하는 메서드
  resizeChartsOnSlide(slideIndex) {
    const slideComponentMaps = [
      // 슬라이드 0 (dashboard--item01)
      ['transmissionStatus', 'uninsuredJuneStats', 'weeklyCollectionTrend'],
      // 슬라이드 1 (dashboard--item02)
      ['insuranceReceptionStatus', 'unsubscribedStatsMA', 'uninsuredStatsMF'],
      // 슬라이드 2 (dashboard--item03)
      ['yearlyUninsuredTrend', 'regionalUninsuredDetections'],
    ];

    const componentsToResize = slideComponentMaps[slideIndex] || [];

    componentsToResize.forEach((componentName) => {
      const component = this.components[componentName];
      if (component && typeof component.resizeChart === 'function') {
        component.resizeChart();
      }
    });
  }

  // 각 대시보드 박스에 해당하는 컴포넌트 인스턴스를 생성.
  initComponents() {
    const slide1Boxes = this.$app.querySelectorAll('#dashboard--item01 .box--item');
    const slide2Boxes = this.$app.querySelectorAll('#dashboard--item02 .box--item');
    const slide3Boxes = this.$app.querySelectorAll('#dashboard--item03 .box--item');

    this.components = {
      transmissionStatus: new TransmissionStatus(slide1Boxes[0]),
      uninsuredJuneStats: new UninsuredJuneStats(slide1Boxes[1]),
      weeklyCollectionTrend: new WeeklyCollectionTrend(slide1Boxes[2]),
      insuranceReceptionStatus: new InsuranceReceptionStatus(slide2Boxes[0]),
      unsubscribedStatsMA: new UnsubscribedStatsMA(slide2Boxes[1]),
      uninsuredStatsMF: new UninsuredStatsMF(slide2Boxes[2]),
      yearlyUninsuredTrend: new YearlyUninsuredTrend(slide3Boxes[0]),
      regionalUninsuredDetections: new RegionalUninsuredDetections(slide3Boxes[1]),
    };
  }

  // 모든 API 엔드포인트의 데이터를 병렬로 가져와 각 컴포넌트에 렌더링.
  async fetchAllData() {
    const requests = this.apiEndpoints.map((endpoint) => axios.get(`http://localhost:3000/${endpoint}`));

    // Promise.allSettled를 사용하여 모든 API 요청이 완료될 때까지 기다림 (성공/실패 무관).
    const results = await Promise.allSettled(requests);

    results.forEach((result, index) => {
      const endpointName = this.apiEndpoints[index];
      const component = this.components[endpointName];

      if (component) {
        if (result.status === 'fulfilled') {
          // API 요청 성공 시, 데이터를 컴포넌트에 전달하여 렌더링.
          component.render(result.value.data);
        } else {
          // API 요청 실패 시, 컴포넌트에 null을 전달하여 에러 상태를 렌더링.
          console.error(`'${endpointName}' 데이터를 가져오는 데 실패했습니다:`, result.reason);
          component.render(null); // render(null)은 컴포넌트 내부에서 에러 UI를 렌더링.
        }
      }
    });

    // 초기 데이터 로드 후 첫 번째 슬라이드의 차트들을 리사이즈
    setTimeout(() => {
      this.resizeChartsOnSlide(0);
    }, 200);
  }

  /**
   * 설정된 시간 간격으로 페이지를 새로고침하여 데이터를 갱신합니다.
   */
  initDataRefresh() {
    if (this.DATA_REFRESH_INTERVAL > 0) {
      setInterval(() => {
        console.log(`${new Date().toLocaleTimeString()}: 데이터 갱신을 위해 페이지를 새로고침합니다.`);
        location.reload();
      }, this.DATA_REFRESH_INTERVAL);
    }
  }
}
