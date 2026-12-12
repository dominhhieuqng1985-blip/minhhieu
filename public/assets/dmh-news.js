(function(){
  var today=document.querySelector('[data-today]');
  if(today){try{today.textContent=new Intl.DateTimeFormat('vi-VN',{weekday:'long',day:'numeric',month:'numeric',year:'numeric',timeZone:'Asia/Saigon'}).format(new Date());}catch(e){}}
  // Admin-managed menu: labels/order/visibility can be changed in Admin tổng.
  // Static links remain the no-JS fallback; failure keeps the built-in menu.
  var bar=document.querySelector('.catbar-in');
  if(bar&&window.fetch){
    fetch('https://voice.vemaybaynhauyen.com/api/site-menu',{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(d){
      if(!d||!Array.isArray(d.items)||!d.items.length)return;
      var current=location.pathname.replace(/\/$/,'')||'/';
      bar.innerHTML=d.items.filter(function(x){return x.enabled!==false;}).map(function(x){
        var a=document.createElement('a');a.href=x.url;a.textContent=x.label;
        if(x.url.replace(/\/$/,'')===current)a.className='active';
        return a.outerHTML;
      }).join('')+'<a class="catbar-all" href="/bai-viet">Tất cả bài viết</a>';
    }).catch(function(){});
  }
  if(!document.body.classList.contains('dmh-article'))return;
  var bar2=document.createElement('div');bar2.className='progress';document.body.appendChild(bar2);
  addEventListener('scroll',function(){var h=document.documentElement;var max=h.scrollHeight-h.clientHeight;bar2.style.width=(max>0?(h.scrollTop/max*100):0)+'%';},{passive:true});
  var cats=[
    ['ai','AI','/chuyen-muc/ai'],['mh-chat','MH Chat','/chuyen-muc/mh-chat'],
    ['giong-noi-ai','Giọng Nói AI','/chuyen-muc/giong-noi-ai'],['studio','Studio','/chuyen-muc/studio'],
    ['bao-mat','Bảo mật','/chuyen-muc/bao-mat'],['huong-dan','Hướng dẫn','/chuyen-muc/huong-dan']
  ];
  var wrap=document.querySelector('.wrap');
  if(wrap){
    var nav=document.createElement('nav');nav.className='catbar';nav.setAttribute('aria-label','Chuyên mục');
    nav.innerHTML='<div class="shell catbar-in"><a href="/bai-viet">Mới nhất</a>'+cats.map(function(c){return '<a href="'+c[2]+'">'+c[1]+'</a>';}).join('')+'<a class="catbar-all" href="/bai-viet">Tất cả bài viết</a></div>';
    document.body.insertBefore(nav,wrap);
  }
  var related={
    'meta-siet-noi-dung-ai-khong-gan-nhan-nha-sang-tao-can-lam-gi':[['83% lao động Việt đã dùng AI — vì sao việc vẫn nhiều hơn?','/bai-viet/83-phan-tram-lao-dong-viet-dung-ai-vi-sao-viec-van-nhieu-hon'],['AI tạo video bước sang trang mới','/bai-viet/ai-tao-video-buoc-ngoat-2025'],['Mã hóa đầu-cuối là gì?','/bai-viet/ma-hoa-dau-cuoi-la-gi']],
    'huong-dan-bat-dau-voi-mh-chat':[['Mã hóa đầu-cuối trong nhắn tin là gì?','/bai-viet/ma-hoa-dau-cuoi-la-gi'],['Tạo giọng nói AI tiếng Việt cho video','/bai-viet/tao-giong-noi-ai-tieng-viet-cho-video']],
    'tao-giong-noi-ai-tieng-viet-cho-video':[['Quy trình dựng video tin tức bằng AI','/bai-viet/quy-trinh-dung-video-tin-tuc-bang-ai'],['Quay video bằng điện thoại đẹp hơn','/bai-viet/quay-video-bang-dien-thoai-dep-hon']],
    'quy-trinh-dung-video-tin-tuc-bang-ai':[['Tạo giọng nói AI tiếng Việt cho video','/bai-viet/tao-giong-noi-ai-tieng-viet-cho-video'],['AI tạo video bước sang trang mới','/bai-viet/ai-tao-video-buoc-ngoat-2025']],
    'ma-hoa-dau-cuoi-la-gi':[['Hướng dẫn bắt đầu với MH Chat','/bai-viet/huong-dan-bat-dau-voi-mh-chat'],['Meta siết nội dung AI không gắn nhãn','/bai-viet/meta-siet-noi-dung-ai-khong-gan-nhan-nha-sang-tao-can-lam-gi']]
  };
  var slug=location.pathname.split('/').filter(Boolean).pop();
  var items=related[slug]||[['Bài viết mới nhất','/bai-viet'],['Chuyên mục AI','/chuyen-muc/ai'],['Hướng dẫn thực hành','/chuyen-muc/huong-dan']];
  var main=document.querySelector('main');
  if(main){
    var sec=document.createElement('section');sec.className='related';
    sec.innerHTML='<h2>Đọc tiếp</h2>'+items.map(function(x){return '<a href="'+x[1]+'">'+x[0]+'</a>';}).join('');
    main.insertAdjacentElement('afterend',sec);
  }
})();
