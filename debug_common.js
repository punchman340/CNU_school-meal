const commonui = function () {
    const RES_WIDTH = 1024;
    let winWidth;
    let isPc;
    /** 메인 헤더 */

    const headerEl = $('header');
    const navEl = $('nav');
    const headerMenuEl = $('.header-menu');
    const navListEl1DepthA = $('.dep1 > a');
    const navListEl2DepthA = $('.dep2 > li > a');
    const navListEl2DepthList = $('.dep2');
    const progressLine = $('.progress-line .active');
    const navFoldHeight = 190;
    const headerTopHeight = 130; //헤더 상단

    const navMenuHeight = 75; //메뉴

    const handleWidnowResize = () => {
        winWidth = window.innerWidth;
        detectWinWidth(winWidth);

        if (isPc) {
            scrollEvent();
            $('body').css('overflow-y', 'auto');
            navListEl1DepthA.removeClass('on');
            navListEl2DepthList.stop().show();
        } else {
            navListEl2DepthList.stop().hide();
            navEl.height('100vh');
        }
    };

    $(window).on('resize', handleWidnowResize);

    /** 브라우저 width 체크 */
    const initWinWidth = () => {
        winWidth = window.innerWidth;
        detectWinWidth(winWidth);
    };

    const detectWinWidth = winWidth => {
        isPc = winWidth > RES_WIDTH;
        // headerEl.attr('class', isPc ? 'pc' : 'mo');
        isPc && navEl.height(navFoldHeight);
    };


    /** PC 헤더메뉴 펼침 액션 */
    const btnMenu = $('.btn-menu');
    let isPcMenuOpen = false;

    const handle1DepOver = () => {
        if (!isPc) return;
        isPcMenuOpen = true;
        navListEl1DepthA.removeClass('on');
        navEl.addClass('expand');
        btnMenu.addClass('btn-menu-close');
        $('.nav-list').height('100%');
    };

    const handle2DepOver = e => {
        if (!isPc) return;
        navListEl1DepthA.removeClass('on');
        e.target.parentNode.parentNode.previousElementSibling.classList.add('on');
    };

    const scrollEvent = () => {
        let scrollTop = window.scrollY;
        let docHeight = document.body.offsetHeight;
        let winHeight = window.innerHeight;
        let scrollPercent = scrollTop / (docHeight - winHeight) * 100;

        if (scrollTop > headerTopHeight || window.pageYOffset > headerTopHeight) {
            headerMenuEl.addClass('fixed');
            progressLine.width(`${scrollPercent}%`);
        } else {
            progressLine.width('0%');
            headerMenuEl.removeClass('fixed');
        }
    };

    const handleNavBlur = () => {
        if (!isPc) return;
        isPcMenuOpen = false;
        navEl.removeClass('expand');
        btnMenu.removeClass('btn-menu-close');
        navListEl1DepthA.removeClass('on');
        navEl.height(navFoldHeight);
        $('.nav-list').height(navMenuHeight);
    };

    const pcHeaderEvent = () => {
        scrollEvent();
        $(window).on('scroll', scrollEvent);
        navListEl2DepthList.show();
        navListEl1DepthA.on('mouseenter focus', handle1DepOver);
        navListEl2DepthA.on('mouseenter focus', handle2DepOver);
        headerMenuEl.on('mouseleave blur', handleNavBlur);
    };

    /** MO 헤더메뉴 */
    const moHeaderEvent = () => {
        if (!isPc) {
            navListEl2DepthList.hide();
        }

        navListEl1DepthA.on('click', function (e) {
            if (isPc) return;
            e.preventDefault();
            navListEl2DepthList.stop().slideUp();

            if ($(this).hasClass('on')) {
                $(this).removeClass('on');
            } else {
                navListEl1DepthA.removeClass('on');
                $(this).addClass('on');
            }

            $(this).next().stop().slideToggle();
        });
    };


    /** PC 전체 메뉴 */
    const handleMenu = () => {
        if (isPcMenuOpen) {
            handleNavBlur();
        } else {
            handle1DepOver();
        }
    };

    btnMenu.on('click', handleMenu);

    /** MO 전체 메뉴 */
    const btnMobileMenu = $('.btn-mobile-menu');
    const btnMobileSearch = $('.btn-mobile-search');
    const dimMobile = $('.dim-mobile');
    const btnMobileClose = $('.btn-mobile-close');

    const showMobileMenu = () => {
        $('body').css('overflow-y', 'hidden');
        headerEl.addClass('expand');
    };

    const hideMobileMenu = () => {
        $('body').css('overflow-y', 'auto');
        headerEl.removeClass('expand');
    };

    btnMobileMenu.on('click', showMobileMenu);
    btnMobileSearch.on('click', showMobileMenu);
    dimMobile.on('click', hideMobileMenu);
    btnMobileClose.on('click', hideMobileMenu);

    /** 금주의 핫뉴스 새로고침 */
    const btnRankRefresh = $('.btn-rank-refresh');
    const refreshTime = 2000;
    btnRankRefresh.on('click', () => {
        btnRankRefresh.addClass('on');
        setTimeout(() => {
            btnRankRefresh.removeClass('on');
        }, refreshTime);
    });

    const bannerZoneSwiper = new Swiper('.banner-slider', {
      navigation: {
        prevEl: '.btn-banner-prev',
        nextEl: '.btn-banner-next'
      },
      speed: 1000,
      loop : true, // 슬라이드 반복 여부
      loopAdditionalSlides : 1, // 슬라이드 반복 시 마지막 슬라이드에서 다음 슬라이드가 보여지지 않는 현상 수정
      autoplay: {
        delay: 2000,
        disableOnInteraction : true
      },
      allowTouchMove: true,
      centeredSlides : true,
      slidesPerView: 'auto'
    });
    const btnBannerZoneStop = $('.btn-banner-play');

    const handleSlideControl = (elem, swiper) => {
      let isVisualAutoPlay = true;
      elem.on('click', function () {
        if (isVisualAutoPlay) {
          swiper.autoplay.stop();
          elem.addClass('play');
          elem.attr('aria-label', '재생');
          isVisualAutoPlay = false;
        } else {
          swiper.autoplay.start();
          elem.removeClass('play');
          elem.attr('aria-label', '정지');
          isVisualAutoPlay = true;
        }
      });
    };

    handleSlideControl(btnBannerZoneStop, bannerZoneSwiper);

    /** 초기화 Function */
    initWinWidth();
    pcHeaderEvent();
    moHeaderEvent();
}();




$(document).ready(function () {

    $(window).resize(function() {
        if($(window).width() < 1024) {
            $("header").removeClass('pc');
        } else {
            $("header").addClass('pc');

        }
    });

    //top
    var top = $("#to_top");
    top.click(function () {
        $('body,html').animate({ scrollTop: 0 }, 500); return false;
    });

    //3depth
    $('.dep2 > li > a').click(function (e) {
        $(this).parent().find('.dep3').stop().slideToggle();
        if ($(this).parent().hasClass('on')) {
            $(this).parent().removeClass('on');
        } else {
            $(this).parent().addClass("on").siblings().removeClass("on");
        }

        // if($(".dep3").is(':visible') == true){
        //   e.preventDefault();

        // }
    });

    //search
    $('.util-menu .btn-search').on('click', function () {
        $('.search-area').addClass("on");
        $('body').addClass("on");
        $('#keyword').focus();
    });
    $('.search-area .close').click(function (e) {
        $('.search-area').removeClass("on");
        $('body').removeClass("on");
    });

    /*
    $("#keyword").keydown(function () {
        if (event.keyCode === 13) {
            event.preventDefault();
        };
    });
    */
});


//상단 검색
function goSearch() {
    if ($("#keyword").val() != "") {
        $("#searchForm").submit();
    }
}



/*******************************************************
작 성 자  :
작성목적  :  그리드뷰에서 모든 항목을 선택/해제 한다.
Parameter :
반환 값   :  string
*******************************************************/
function uSelectAll(Obj) {
    var oItem = Obj.children;
    var theBox = (Obj.type == "checkbox") ? Obj : Obj.children.item[0];
    xState = theBox.checked;
    elm = theBox.form.elements;

    for (i = 0; i < elm.length; i++) {
        if (elm[i].type == "checkbox" && elm[i].id != theBox.id) {
            if (elm[i].checked != xState)
                elm[i].click();
        }
    }
}
