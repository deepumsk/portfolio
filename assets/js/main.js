/**
* Template Name: iPortfolio - v1.5.1
* Template URL: https://bootstrapmade.com/iportfolio-bootstrap-portfolio-websites-template/
* Author: BootstrapMade.com
* License: https://bootstrapmade.com/license/
*/
!(function($) {
  "use strict";

  // Hero typed
  if ($('.typed').length) {
    var typed_strings = $(".typed").data('typed-items');
    // Items are separated by "|" so an item can itself contain commas
    typed_strings = typed_strings.split('|').map(function(item) {
      return item.trim();
    });
    new Typed('.typed', {
      strings: typed_strings,
      loop: true,
      typeSpeed: 100,
      backSpeed: 50,
      backDelay: 2000
    });
  }

  // Smooth scroll for the navigation menu and links with .scrollto classes
  // In-page links ("#contact") are matched on the raw href too, so they keep
  // scrolling even when the page is served with a <base href> (e.g. inside an
  // embedded preview), where this.pathname no longer matches location.pathname
  $(document).on('click', '.nav-menu a, .scrollto', function(e) {
    var rawHref = $(this).attr('href') || '';
    var isInPage = rawHref.charAt(0) === '#' ||
      (location.pathname.replace(/^\//, '') == this.pathname.replace(/^\//, '') && location.hostname == this.hostname);
    if (isInPage) {
      e.preventDefault();
      var target = $(rawHref.charAt(0) === '#' ? rawHref : this.hash);
      if (target.length) {

        var scrollto = target.offset().top;

        $('html, body').animate({
          scrollTop: scrollto
        }, 1500, 'easeInOutExpo');

        if ($(this).parents('.nav-menu, .mobile-nav').length) {
          $('.nav-menu .active, .mobile-nav .active').removeClass('active');
          $(this).closest('li').addClass('active');
        }

        if ($('body').hasClass('mobile-nav-active')) {
          $('body').removeClass('mobile-nav-active');
          $('.mobile-nav-toggle i').toggleClass('icofont-navigation-menu icofont-close');
        }
        return false;
      }
    }
  });

  // Activate smooth scroll on page load with hash links in the url
  $(document).ready(function() {
    if (window.location.hash) {
      var initial_nav = window.location.hash;
      if ($(initial_nav).length) {
        var scrollto = $(initial_nav).offset().top;
        $('html, body').animate({
          scrollTop: scrollto
        }, 1500, 'easeInOutExpo');
      }
    }
  });

  $(document).on('click', '.mobile-nav-toggle', function(e) {
    $('body').toggleClass('mobile-nav-active');
    $('.mobile-nav-toggle i').toggleClass('icofont-navigation-menu icofont-close');
  });

  $(document).click(function(e) {
    var container = $(".mobile-nav-toggle");
    if (!container.is(e.target) && container.has(e.target).length === 0) {
      if ($('body').hasClass('mobile-nav-active')) {
        $('body').removeClass('mobile-nav-active');
        $('.mobile-nav-toggle i').toggleClass('icofont-navigation-menu icofont-close');
      }
    }
  });

  // Navigation active state on scroll
  var nav_sections = $('section');
  var main_nav = $('.nav-menu, .mobile-nav');

  // Only the home page has in-page (#section) menu links; detail pages keep
  // their fixed "Portfolio" highlight
  var has_page_sections = main_nav.find('a[href^="#"]').length > 0;

  $(window).on('scroll', function() {
    if (!has_page_sections) return;
    var cur_pos = $(this).scrollTop() + 200;

    nav_sections.each(function() {
      var top = $(this).offset().top,
        bottom = top + $(this).outerHeight();

      if (cur_pos >= top && cur_pos <= bottom) {
        if (cur_pos <= bottom) {
          main_nav.find('li').removeClass('active');
        }
        main_nav.find('a[href="#' + $(this).attr('id') + '"]').parent('li').addClass('active');
      }
      if (cur_pos < 300) {
        $(".nav-menu ul:first li:first").addClass('active');
      }
    });

    // At the bottom of the page the last section (Contact) can't reach the
    // trigger line, so highlight the last menu item explicitly
    if ($(this).scrollTop() + $(this).height() >= $(document).height() - 5) {
      main_nav.find('li').removeClass('active');
      main_nav.find('li:last').addClass('active');
    }
  });

  // Links marked .js-new-window open in a separate, centered browser window
  // (falls back to a new tab via target="_blank" if popups are blocked)
  $(document).on('click', '.js-new-window', function(e) {
    var w = Math.min(1100, screen.availWidth - 40),
      h = Math.min(850, screen.availHeight - 40),
      left = Math.round((screen.availWidth - w) / 2),
      top = Math.round((screen.availHeight - h) / 2);
    var win = window.open(this.href, '_blank',
      'popup=yes,width=' + w + ',height=' + h + ',left=' + left + ',top=' + top + ',resizable=yes,scrollbars=yes');
    if (win) {
      win.opener = null;
      e.preventDefault();
    }
  });

  // Back to top button
  $(window).scroll(function() {
    if ($(this).scrollTop() > 100) {
      $('.back-to-top').fadeIn('slow');
    } else {
      $('.back-to-top').fadeOut('slow');
    }
  });

  $('.back-to-top').click(function() {
    $('html, body').animate({
      scrollTop: 0
    }, 1500, 'easeInOutExpo');
    return false;
  });

  // jQuery counterUp
  $('[data-toggle="counter-up"]').counterUp({
    delay: 10,
    time: 1000
  });

  // Skills section
  $('.skills-content').waypoint(function() {
    $('.progress .progress-bar').each(function() {
      $(this).css("width", $(this).attr("aria-valuenow") + '%');
    });
  }, {
    offset: '80%'
  });

  // Porfolio isotope and filter. Set up as soon as the page is ready, not on
  // window load: a slow or blocked image (or font, or badge) would otherwise
  // leave the filter tabs doing nothing until every file had arrived.
  $(function() {
    var $grid = $('.portfolio-container');
    if (!$grid.length) return;
    var portfolioIsotope = $grid.isotope({
      itemSelector: '.portfolio-item',
      layoutMode: 'fitRows'
    });
    var relayout = function() {
      if ($grid.is(':visible')) portfolioIsotope.isotope('layout');
    };

    // Images change the cards' heights as they arrive: re-arrange the grid
    var pending;
    $grid.find('img').each(function() {
      if (this.complete) return;
      $(this).one('load error', function() {
        clearTimeout(pending);
        pending = setTimeout(relayout, 80);
      });
    });
    $(window).on('load', relayout);

    $('#portfolio-flters').on('click', 'li', function() {
      $("#portfolio-flters li").removeClass('filter-active');
      $(this).addClass('filter-active');

      var filter = $(this).data('filter');

      // Show a "coming soon" note when a category has no projects yet
      var isEmpty = filter !== '*' && $grid.find(filter).length === 0;
      $('#portfolio-empty').prop('hidden', !isEmpty);
      $grid.toggle(!isEmpty);
      portfolioIsotope.isotope({
        filter: filter
      });
      if (!isEmpty) relayout();
      aos_init();
    });

    // Initiate venobox (lightbox feature used in portofilo)
    $('.venobox').venobox();
  });

  // Testimonials carousel (uses the Owl Carousel library)
  $(".testimonials-carousel").owlCarousel({
    autoplay: true,
    dots: true,
    loop: true,
    responsive: {
      0: {
        items: 1
      },
      768: {
        items: 2
      },
      900: {
        items: 3
      }
    }
  });

  // Portfolio details carousel
  $(".portfolio-details-carousel").owlCarousel({
    autoplay: true,
    dots: true,
    loop: true,
    items: 1
  });

  // Init AOS
  function aos_init() {
    AOS.init({
      duration: 1000,
      easing: "ease-in-out-back",
      once: true
    });
  }
  $(window).on('load', function() {
    aos_init();
  });

})(jQuery);