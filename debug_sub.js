const subui = function () {
  /** 추천 뉴스 */
  const recommendSwiper = new Swiper('.recommend-slider', {
    navigation: {
      prevEl: '.btn-recommend-prev',
      nextEl: '.btn-recommend-next'
    },
    speed: 1000,
    loop: true,
    allowTouchMove: true,
    spaceBetween: 20,
    slidesPerView: 1
  });
}();


  //확대, 축소
  var nowZoom = 100;
  function zoomOut() {
    nowZoom = nowZoom - 10;
    if(nowZoom <= 70) nowZoom = 70;
    zooms();
  }

  function zoomIn() {
      nowZoom = nowZoom + 10;
      if(nowZoom >= 200) nowZoom = 150;
      zooms();
  }

  function zoomReset(){
    nowZoom = 100;
    zooms();
  }

  function zooms(){
    document.body.style.zoom = nowZoom + '%';
    if(nowZoom==70){
      alert ("30%축소 되었습니다. 더 이상 축소할 수 없습니다.");
    }
    if(nowZoom==150){
      alert ("150%확대 되었습니다. 더 이상 확대할 수 없습니다.");
    }
  }





$(document).ready(function () {

  /* sub sns */
  $('.ico-share').click(function () {
    var href = location.href;
    $("#copy_adrr_txt").val(href);
    $('.sns-box').css('display', 'block');
  })
  $('.sns_close').click(function () {
    $('.sns-box').css('display', 'none');
  });
  Kakao.init('a5655d097283665451732de78afe9257'); // 사용할 앱의 JavaScript 키 설정
  // 카카오링크 버튼 생성
  Kakao.Link.createDefaultButton({
    container: '#kakaotalk', // HTML에서 작성한 ID값
    objectType: 'feed',
    content: {
      title: $("meta[property='og:title']").attr("content"),
      // description: '카카오공유하기 시 설명',
      imageUrl: $("meta[property='og:image']").attr("content"),
      imageWidth: 250,
      imageHeight: 50,
      link: {
        mobileWebUrl: location.href,
        webUrl: location.href,
      },
    },    
    installTalk: true,// 카카오톡 미설치 시 카카오톡 설치 경로이동
  });
  $("a.sns_link").click(function (e) {
    e.preventDefault();
    var snstype = $(this).attr('data-type');
    var href = encodeURIComponent(location.href);
    var title = document.title;
    var url;

    if (snstype == 'facebook') {
        url = '//www.facebook.com/sharer/sharer.php?u=' + href + '&t=' + title;
    }
    else if (snstype == 'twitter') {
        url = '//twitter.com/intent/tweet?text=' + encodeURIComponent(title) + ' ' + href;
    }
    else if (snstype == 'kakaostory') {
        url = 'https://story.kakao.com/share?url=' + href;
    }
    else if (snstype == 'band') {
        url = 'http://www.band.us/plugin/share?body=' + encodeURIComponent(title) + '%0A' + href;
    }
    else {
        return false;
    }

    if (!snstype || !href || !title || !url) return;

    window.open(url, 'sns_share', 'scrollbars=yes,toolbar=yes,resizable=yes,width=800,height=600,left=0,top=0');

    return false;

  });
  $("#copy_addr_btn").click(function () {
      $("#copy_adrr_txt").select();
      document.execCommand("copy");
      alert("복사완료");
  });



  //뉴스 좋아요
  $('.ico-like').click(function () {
    if ($(this).hasClass("on")) {
        $(this).removeClass("on")
    } else {
        $(this).addClass("on").siblings().removeClass("on");;
    }
  });

  //table scroll
  $(".m-touch-help").each(function () {
    $(this).scroll(function () {
        $(this).find(".ico-touch-help").fadeOut();
    });
  });



  //sub-nav
  // $('.sub-nav > ul > li').hover(function(){
  //   $(this).find('.dep03').stop().slideDown();
  //   $(this).addClass("on")
  // }, function() {
  //   $(this).find('.dep03').stop().slideUp();
  //   $(this).removeClass("on")
  // });
  $('.sub-title .sub-nav > li').click(function () {
    $(this).toggleClass("on");
    $(this).find('.dep03').stop().slideToggle();
    $(".sub-title .sub-nav ul").not($(this).children()).slideUp();
    $(".sub-title .sub-nav").not($(this)).removeClass("on");
    if ($(this).hasClass("on")) {
        $(this).siblings().removeClass("on");;
    } else {
    }
  });


  //tab
  $('ul.tabs li').click(function () {
    var tab_id = $(this).attr('data-tab');

    $('ul.tabs li').removeClass('on');
    $('.tab-content').removeClass('current');

    $(this).addClass('on');
    $("#" + tab_id ).addClass('current');
  });

  //tab-mobile
  $(".sub-tab-mo").click(function () {
    if ($(window).width() < 768) {
        $('.sub-tab li').removeClass('on')
        $(".sub-tab ").stop().slideToggle();
        if ($(".tab-wrap ").hasClass("show")) {
            $(".tab-wrap").removeClass("show");
        } else {
            $(".tab-wrap").addClass("show").siblings().removeClass("show");
            $(".sub-tab").css("display",'flex');
        }
      }
  });




  //view 글씨키우기
  $(".content-info .ico-text button").click(function() {
		var $text = $(".content-body .content-detail p, .content-body .content-detail div");
		var currentSize = $text.css("fontSize");	/* 폰트사이즈를 알아낸다. */
		var num = parseFloat(currentSize, 10);	/* parseFloat()은 숫자가 아니면 숫자가 아니라는 뜻의 NaN을 반환한다. */
		var unit = currentSize.slice(-2);	/* 끝에서부터 두자리의 문자를 가져온다. */

		if(this.id == "ft-plus"){
			num *= 1.1;	/* num = num * 1.4 와 동일하다. */
		} else if(this.id == "ft-minus") {
			num /= 1.1;	/* num = num / 1.4 와 동일하다. */
		}

		$text.css("fontSize", num + unit);
	});

  //전체 키우기
  // $(".sub-title .ico-text button").click(function() {
  //   var $body = $('body');
  //   var currentbody = $body.css("zoom");
  //   var numbody = parseFloat(currentbody, 10);

  //   if(this.id == "ft-plus"){
  //     numbody *= 1.05;	/* num = 1.05 * 2 와 동일하다. */
  //   } else if(this.id == "ft-minus") {
  //     numbody /= 1.05;	/* num = 1.05 / 2 와 동일하다. */
  //   }

  //   $body.css("zoom", numbody );
  // });



  //sub-tab scroll button
  $(".tab-wrap button").click(function () {
    try {
        var offsetLeft;
        if ($(this).hasClass("sub-tab-prev"))
            offsetLeft = "-=600";
        else if ($(this).hasClass("sub-tab-next"))
            offsetLeft = "+=600";

        $(".sub-tab-core").stop().animate({ "scrollLeft": offsetLeft }, 400);

    } catch (e) { alert(e); }

  });


});



/* ---------------------------------------------------------------------
설명	: 화면의 컨텐츠 영역을 인쇄용 새창에 표시합니다.
사용예	:
_ContentPrint('div_id', './css', 'default', 'page', 'sub05', '500', '600', 'yes', 'no')
_ContentPrint('div_id', './css', 'default', 'page', 'sub05')
_ContentPrint('div_id')
---------------------------------------------------------------------- */
function _ContentPrint(div, width, height, resizable, scrollbars, BoardCss) {
  try {
    //기본값 설정
    if (width == null) width = '750';
    if (height == null) height = '550';
    if (resizable == null) resizable = 'yes';
    if (scrollbars == null) scrollbars = 'yes';

    //div 내 HTML 추출
    var subHTML = document.getElementById(div).innerHTML;



    var PrintWindow = window.open('', 'prints', 'toolbar=no, location=no, directories=no, status=yes, menubar=no, scrollbars=' + 1 + ', resizable=' + resizable + ', width=' + width + ', height=' + height);

    //기본 HTML
    printBoxHTML = "<!DOCTYPE html>";
    printBoxHTML += "<html xmlns=\"http://www.w3.org/1999/xhtml\">";
    printBoxHTML += "<head><title>" + document.title + " 인쇄용 화면</title>";
    printBoxHTML += "<meta http-equiv=\"X-UA-Compatible\" content=\"IE=edge\" />";
    printBoxHTML += "<script type=\"text/javascript\" src=\"/Common/js/jquery.min.js\"></script>";

    //스타일시트 추가
    var links = document.getElementsByTagName('link');
    $(links).each(function () {
        printBoxHTML += "<link rel=\"stylesheet\" href=\"" + $(this).attr('href') + "\" type=\"text/css\" />";
        // this is your href for the link tag in the loop

    });

    //추가 스타일시트 및 스크립트 import(환경에 맞게 수정)

    //기본 HTML
    printBoxHTML += "</head><body>";


    //컨텐츠 영역
    printBoxHTML += "<div id=\"" + div + "\">" + subHTML + "</div>";

    //인쇄 창 스크립트
    printBoxHTML += "<" + "script type=\"text/javascript\">";
    printBoxHTML += "window.print();";
    printBoxHTML += "</script>";

    //태그종료
    printBoxHTML += "</body></html>";
    PrintWindow.document.write(printBoxHTML);
    //IE11에서 동작하도록 변경
    if (navigator.userAgent.indexOf('MSIE') !== -1 || navigator.appVersion.indexOf('Trident/') > 0) {
        PrintWindow.location.reload();
    }


  }
  catch (err) {
      alert(err.message);
      PrintWindow.close();
  }
}

