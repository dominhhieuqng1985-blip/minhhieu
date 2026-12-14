(function(){
  if(window.__dmhNewsLoaded)return;window.__dmhNewsLoaded=true;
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

  // NEWS-MOBILE-LEAD: real comment counts inline after lead summaries.
  var __cmtCounts=null;
  function fillCommentCounts(){
    var els=document.querySelectorAll('[data-comment-count]');
    if(!els.length||!window.fetch)return;
    if(!__cmtCounts){
      __cmtCounts=fetch('https://voice.vemaybaynhauyen.com/api/news/v1/articles?limit=50&sort=latest',{cache:'no-store'})
        .then(function(r){return r.ok?r.json():null;})
        .then(function(d){var m={};if(d&&d.articles)d.articles.forEach(function(a){m[a.slug]=a.comment_count||0;});return m;})
        .catch(function(){return {};});
    }
    __cmtCounts.then(function(m){
      els.forEach(function(el){
        var host=el.closest('[data-news-slug]');
        var slug=host?host.getAttribute('data-news-slug'):'';
        var n=(slug&&m[slug]!=null)?m[slug]:0;
        var s=el.querySelector('span');if(s)s.textContent=n;
        el.setAttribute('aria-label',n+' ý kiến — xem ý kiến về bài viết');
      });
    });
  }
  fillCommentCounts();
  // NEWS-CMS-FULL: bai moi tu toa soan (admin /admin/bai-viet),
  // the bai bat buoc anh bia minh hoa; chuyen muc loc theo trang.
  (function(){
    if(!window.fetch)return;
    var path=location.pathname.replace(/\/$/,'')||'/';
    var cat='';var m=path.match(/^\/chuyen-muc\/([a-z0-9-]+)$/);
    if(m)cat=m[1];
    if(!(path==='/'||path==='/bai-viet'||cat))return;
    var anchor=document.querySelector('.topgrid')||document.querySelector('.page-head');
    if(!anchor)return;
    fetch('https://voice.vemaybaynhauyen.com/api/news/articles?limit=12'+(cat?'&cat='+encodeURIComponent(cat):''),{cache:'no-store'})
    .then(function(r){return r.ok?r.json():null;}).then(function(d){
      if(!d||!d.articles)return;
      // NEWS-DEDUPE-HOME: never repeat an article already on the page
      // (static cards carry data-news-slug) or twice within this block.
      var shown={};document.querySelectorAll('[data-news-slug]').forEach(function(el){shown[el.getAttribute('data-news-slug')]=1;});
      var items=d.articles.filter(function(a){
        if(shown[a.slug])return false;
        shown[a.slug]=1;return true;
      }).slice(0,6);
      if(!items.length)return;
      function esc(x){return String(x==null?'':x).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
      function dt(ts){try{return new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Saigon'}).format(new Date(ts*1000));}catch(e){return '';}}
      var sec=document.createElement('section');sec.className='section shell cms-sec';
      sec.innerHTML='<div class="sec-head"><h2>'+(cat?'Bài mới trong chuyên mục':'Bài mới nhất')+'</h2><p>Cập nhật hằng ngày từ MINH HIẾU AI.</p><a class="see" href="/bai-viet">Xem thêm →</a></div>'+
      '<div class="cms-grid">'+items.map(function(a){
        return '<article class="cms-card" data-news-slug="'+esc(a.slug)+'"><a class="cms-thumb" href="'+esc(a.url)+'">'+(a.cover?'<img src="'+esc(a.cover)+'" alt="'+esc(a.cover_alt||a.title)+'" loading="lazy" width="1200" height="675">':'<span class="news-img-placeholder" aria-hidden="true">›</span>')+'</a>'+
        '<div class="cms-body"><a class="kicker" href="/chuyen-muc/'+esc(a.category_id)+'">'+esc(a.category_label||a.category_id)+'</a>'+
        '<h3><a href="'+esc(a.url)+'" title="'+esc(a.title)+'">'+esc(a.display_title||a.short_title||a.title)+'</a></h3><p>'+esc(a.excerpt)+' <a class="lead-cmt" data-comment-count href="'+esc(a.url)+'#y-kien" aria-label="Xem ý kiến về bài viết"><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 8.5-8.5 8.38 8.38 0 0 1 8.5 8.5z"/></svg><span>0</span></a></p>'+
        '<span class="cms-date">'+dt(a.publish_at||a.created_at)+'</span></div></article>';
      }).join('')+'</div>';
      anchor.insertAdjacentElement('afterend',sec);fillCommentCounts();
    }).catch(function(){});
  })();
  // NEWS-SEARCH: trang tim kiem that cho kinh lup.
  (function(){
    var root=document.querySelector('[data-news-search]');if(!root)return;
    var API='https://voice.vemaybaynhauyen.com';
    var form=root.querySelector('form'),qEl=root.querySelector('[name=q]'),
        catEl=root.querySelector('[name=cat]'),out=root.querySelector('.search-results'),
        status=root.querySelector('.search-status'),more=root.querySelector('.search-more');
    var cursor='',timer=0;
    function esc(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
    function dt(ts){try{return new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Saigon'}).format(new Date(ts*1000));}catch(e){return '';}}
    function card(a){
      return '<article class="search-card"><a class="search-thumb" href="'+esc(a.url)+'">'+(a.cover?'<img src="'+esc(a.cover)+'" alt="'+esc(a.cover_alt||a.title)+'" loading="lazy" width="1200" height="675">':'<span class="news-img-placeholder" aria-hidden="true">›</span>')+'</a>'+
      '<div><a class="kicker" href="/chuyen-muc/'+esc(a.category.id)+'">'+esc(a.category.label||a.category.name)+'</a>'+
      '<h3><a href="'+esc(a.url)+'" title="'+esc(a.title)+'">'+esc(a.display_title||a.short_title||a.title)+'</a></h3><p>'+esc(a.excerpt)+' <a class="lead-cmt" data-comment-count href="'+esc(a.url)+'#y-kien" aria-label="Xem ý kiến về bài viết"><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 8.5-8.5 8.38 8.38 0 0 1 8.5 8.5z"/></svg><span>0</span></a></p>'+
      '<div class="story-meta"><time>'+dt(a.published_at)+'</time><span>'+a.comment_count+' ý kiến</span><span>'+a.views+' lượt xem</span></div></div></article>';
    }
    function run(reset){
      var q=qEl.value.trim(),cat=catEl.value;
      if(reset){cursor='';out.innerHTML='';}
      status.textContent='Đang tìm…';more.classList.add('hidden');
      var url=API+'/api/news/v1/articles?limit=20&sort=latest'+
        (q?'&q='+encodeURIComponent(q):'')+(cat?'&cat='+encodeURIComponent(cat):'')+
        (cursor?'&cursor='+encodeURIComponent(cursor):'');
      fetch(url,{cache:'no-store'}).then(function(r){return r.json();}).then(function(d){
        if(!d.ok)throw new Error('bad');
        var items=d.articles||[];
        out.insertAdjacentHTML('beforeend',items.map(card).join(''));
        cursor=d.next_cursor||'';
        more.classList.toggle('hidden',!d.has_more);
        status.textContent=q?('Kết quả cho “'+q+'”'+(items.length?'':' — chưa tìm thấy bài phù hợp.')):'Bài viết mới nhất';
        if(reset&&!items.length)out.innerHTML='<p class="search-empty">Chưa có bài phù hợp. Thử từ khóa ngắn hơn hoặc chọn chuyên mục khác.</p>';
        var u=new URL(location.href);
        if(q)u.searchParams.set('q',q);else u.searchParams.delete('q');
        if(cat)u.searchParams.set('cat',cat);else u.searchParams.delete('cat');
        history.replaceState(null,'',u.pathname+u.search);
      }).catch(function(){status.textContent='Chưa tìm được lúc này. Kiểm tra kết nối rồi thử lại.';});
    }
    form.addEventListener('submit',function(ev){ev.preventDefault();run(true);});
    qEl.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(function(){run(true);},450);});
    catEl.addEventListener('change',function(){run(true);});
    more.onclick=function(){run(false);};
    var params=new URLSearchParams(location.search);
    qEl.value=params.get('q')||'';catEl.value=params.get('cat')||'';
    run(true);setTimeout(function(){qEl.focus();},250);
  })();
  // NEWS-COMMENTS: bo cuc Y kien kieu bao dien tu (desktop + mobile).
  (function(){
    var slug='';
    var holder=document.querySelector('[data-news-comments]');
    if(holder)slug=holder.getAttribute('data-slug')||'';
    if(!slug&&document.body.classList.contains('dmh-article')){
      slug=location.pathname.split('/').filter(Boolean).pop()||'';
    }
    if(!slug||slug==='doc')return;
    var API='https://voice.vemaybaynhauyen.com';
    var existing=document.querySelectorAll('.dmh-comments,#y-kien');
    for(var ei=1;ei<existing.length;ei++)existing[ei].remove();
    if(existing.length&&existing[0].dataset.dmhCommentsReady==='1')return;
    var sec=holder||existing[0]||document.createElement('section');
    sec.className='dmh-comments';sec.id='y-kien';sec.dataset.dmhCommentsReady='1';
    if(!holder){
      var main=document.querySelector('main');
      if(!main)return;
      main.insertAdjacentElement('afterend',sec);
    }
    var sort='interested',offset=0,total=0,started=Date.now(),replyTo=0;
    var visitor='';
    try{
      visitor=localStorage.getItem('dmh-news-visitor')||'';
      if(!visitor){visitor='v'+Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);localStorage.setItem('dmh-news-visitor',visitor);}
    }catch(e){visitor='v'+Date.now().toString(36)+Math.random().toString(36).slice(2);}
    var savedName='';try{savedName=localStorage.getItem('dmh-news-name')||'';}catch(e){}
    sec.innerHTML=
      '<div class="cmt-head"><h2>Ý kiến <span data-cmt-total>(0)</span></h2>'+
      '<div class="cmt-sort" role="tablist" aria-label="Sắp xếp bình luận">'+
      '<button type="button" data-sort="interested" class="on">Quan tâm nhất</button>'+
      '<button type="button" data-sort="newest">Mới nhất</button>'+
      '<button type="button" data-sort="oldest">Cũ nhất</button></div></div>'+
      '<p class="cmt-rules">Vui lòng tuân thủ quy định khi chia sẻ quan điểm. Không đăng liên kết lừa đảo, quảng cáo, số điện thoại hoặc nội dung xúc phạm.</p>'+
      '<form class="cmt-form" novalidate>'+
      '<div class="cmt-avatar cmt-me" aria-hidden="true">?</div><div class="cmt-fields">'+
      '<input class="cmt-name" maxlength="60" autocomplete="name" placeholder="Tên hiển thị" aria-label="Tên hiển thị">'+
      '<textarea class="cmt-body" maxlength="1000" rows="3" placeholder="Chia sẻ ý kiến của bạn…" aria-label="Nội dung bình luận"></textarea>'+
      '<input class="cmt-honey" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">'+
      '<div class="cmt-form-foot"><span class="cmt-count">0/1000</span><span class="cmt-replying"></span>'+
      '<button type="button" class="cmt-cancel hidden">Hủy trả lời</button>'+
      '<button type="submit" class="cmt-send">Gửi</button></div>'+
      '<p class="cmt-msg" role="status"></p></div></form>'+
      '<div class="cmt-list"><p class="cmt-empty">Đang tải ý kiến…</p></div>'+
      '<button type="button" class="cmt-more hidden">Xem thêm ý kiến</button>';
    var list=sec.querySelector('.cmt-list'),msg=sec.querySelector('.cmt-msg');
    var nameEl=sec.querySelector('.cmt-name'),bodyEl=sec.querySelector('.cmt-body');
    nameEl.value=savedName;
    function esc(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
    function initials(n){var p=String(n||'?').trim().split(/\s+/);return ((p[0]||'?')[0]+(p.length>1?p[p.length-1][0]:'')).toUpperCase();}
    function color(n){var h=0;for(var i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))%360;return 'hsl('+h+' 55% 42%)';}
    function when(ts){
      var s=Math.max(0,Math.floor(Date.now()/1000-ts));
      if(s<60)return 'Vừa xong';if(s<3600)return Math.floor(s/60)+' phút trước';
      if(s<86400)return Math.floor(s/3600)+' giờ trước';
      try{return new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Saigon'}).format(new Date(ts*1000));}catch(e){return '';}
    }
    function item(c,reply){
      var liked=false;try{liked=localStorage.getItem('dmh-cmt-like-'+c.id)==='1';}catch(e){}
      return '<article class="cmt-item'+(reply?' cmt-reply':'')+'" data-id="'+c.id+'">'+
      '<div class="cmt-avatar" style="background:'+color(c.name)+'">'+esc(initials(c.name))+'</div>'+
      '<div class="cmt-main"><div class="cmt-meta"><strong>'+esc(c.name)+'</strong>'+
      (c.is_admin?'<span class="cmt-badge">Chủ trang</span>':'')+
      '<time>'+esc(when(c.created_at))+'</time></div>'+
      '<p>'+esc(c.body).replace(/\n/g,'<br>')+'</p>'+
      '<div class="cmt-actions"><button type="button" data-act="like" class="'+(liked?'on':'')+'">Thích'+(c.likes?' ('+c.likes+')':'')+'</button>'+
      '<button type="button" data-act="reply">Trả lời</button>'+
      '<button type="button" data-act="report">Báo cáo</button></div>'+
      ((c.replies&&c.replies.length)?'<div class="cmt-replies">'+c.replies.map(function(r){return item(r,true);}).join('')+'</div>':'')+
      '</div></article>';
    }
    function load(reset){
      if(reset){offset=0;list.innerHTML='<p class="cmt-empty">Đang tải ý kiến…</p>';}
      fetch(API+'/api/news/v1/comments?slug='+encodeURIComponent(slug)+'&sort='+sort+'&limit=20&offset='+offset,{cache:'no-store'})
      .then(function(r){return r.json();}).then(function(d){
        if(!d.ok){list.innerHTML='<p class="cmt-empty">Chưa tải được ý kiến.</p>';return;}
        total=d.total||0;sec.querySelector('[data-cmt-total]').textContent='('+total+')';
        var html=(d.comments||[]).map(function(c){return item(c,false);}).join('');
        if(reset)list.innerHTML=html||'<p class="cmt-empty">Chưa có ý kiến nào. Hãy là người đầu tiên chia sẻ quan điểm.</p>';
        else list.insertAdjacentHTML('beforeend',html);
        offset+=(d.comments||[]).length;
        sec.querySelector('.cmt-more').classList.toggle('hidden',!d.has_more);
        if(d.enabled===false){sec.querySelector('.cmt-form').classList.add('hidden');msg.textContent='Bình luận đang tạm đóng.';}
      }).catch(function(){list.innerHTML='<p class="cmt-empty">Chưa tải được ý kiến. Kiểm tra kết nối rồi tải lại trang.</p>';});
    }
    sec.querySelectorAll('[data-sort]').forEach(function(b){b.onclick=function(){
      sort=b.getAttribute('data-sort');
      sec.querySelectorAll('[data-sort]').forEach(function(x){x.classList.toggle('on',x===b);});
      load(true);
    };});
    sec.querySelector('.cmt-more').onclick=function(){load(false);};
    bodyEl.addEventListener('input',function(){sec.querySelector('.cmt-count').textContent=bodyEl.value.length+'/1000';});
    nameEl.addEventListener('input',function(){sec.querySelector('.cmt-me').textContent=initials(nameEl.value||'?');});
    sec.querySelector('.cmt-me').textContent=initials(savedName||'?');
    function clearReply(){replyTo=0;sec.querySelector('.cmt-replying').textContent='';sec.querySelector('.cmt-cancel').classList.add('hidden');}
    sec.querySelector('.cmt-cancel').onclick=clearReply;
    list.addEventListener('click',function(ev){
      var b=ev.target.closest('button[data-act]');if(!b)return;
      var art=b.closest('.cmt-item'),id=+art.getAttribute('data-id'),act=b.getAttribute('data-act');
      if(act==='reply'){
        replyTo=id;started=Date.now();
        sec.querySelector('.cmt-replying').textContent='Đang trả lời bình luận';
        sec.querySelector('.cmt-cancel').classList.remove('hidden');
        sec.querySelector('.cmt-form').scrollIntoView({behavior:'smooth',block:'center'});
        setTimeout(function(){bodyEl.focus();},350);return;
      }
      if(act==='report'&&!confirm('Báo cáo bình luận này?'))return;
      b.disabled=true;
      fetch(API+'/api/news/v1/comments/'+act,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:id,visitor:visitor})})
      .then(function(r){return r.json();}).then(function(d){
        b.disabled=false;
        if(!d.ok){msg.textContent=d.error||'Chưa thực hiện được.';return;}
        if(act==='like'){
          try{localStorage.setItem('dmh-cmt-like-'+id,d.liked?'1':'0');}catch(e){}
          b.classList.toggle('on',!!d.liked);b.textContent='Thích'+(d.likes?' ('+d.likes+')':'');
        }else{msg.textContent=d.message||'Đã gửi báo cáo.';}
      }).catch(function(){b.disabled=false;msg.textContent='Mất kết nối, thử lại giúp mình.';});
    });
    sec.querySelector('.cmt-form').addEventListener('submit',function(ev){
      ev.preventDefault();msg.textContent='';
      var name=nameEl.value.trim(),body=bodyEl.value.trim();
      if(name.length<2){msg.textContent='Hãy nhập tên hiển thị.';nameEl.focus();return;}
      if(body.length<2){msg.textContent='Hãy nhập nội dung bình luận.';bodyEl.focus();return;}
      var send=sec.querySelector('.cmt-send');send.disabled=true;send.textContent='Đang gửi…';
      fetch(API+'/api/news/v1/comments',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({slug:slug,name:name,body:body,parent_id:replyTo,
          website:sec.querySelector('.cmt-honey').value,
          elapsed_ms:Date.now()-started})})
      .then(function(r){return r.json().then(function(d){return{status:r.status,d:d};});})
      .then(function(x){
        send.disabled=false;send.textContent='Gửi';
        if(!x.d.ok){msg.textContent=x.d.error||'Chưa gửi được bình luận.';return;}
        try{localStorage.setItem('dmh-news-name',name);}catch(e){}
        bodyEl.value='';sec.querySelector('.cmt-count').textContent='0/1000';
        clearReply();started=Date.now();msg.textContent=x.d.message||'Đã gửi bình luận.';
        if(x.d.status==='approved')load(true);
      }).catch(function(){send.disabled=false;send.textContent='Gửi';msg.textContent='Mất kết nối, bình luận chưa được gửi.';});
    });
    load(true);
  })();
  if(!document.body.classList.contains('dmh-article'))return;
  document.querySelectorAll('.progress').forEach(function(x,i){if(i)x.remove();});
  var bar2=document.querySelector('.progress')||document.createElement('div');bar2.className='progress';if(!bar2.parentNode)document.body.appendChild(bar2);
  addEventListener('scroll',function(){var h=document.documentElement;var max=h.scrollHeight-h.clientHeight;bar2.style.width=(max>0?(h.scrollTop/max*100):0)+'%';},{passive:true});
  var cats=[
    ['cong-nghe','Công nghệ','/chuyen-muc/cong-nghe'],['ai','AI','/chuyen-muc/ai'],['dien-thoai','Điện thoại','/chuyen-muc/dien-thoai'],['internet','Internet','/chuyen-muc/internet'],['khoa-hoc','Khoa học','/chuyen-muc/khoa-hoc'],['mh-chat','MH Chat','/chuyen-muc/mh-chat'],
    ['giong-noi-ai','Giọng Nói AI','/chuyen-muc/giong-noi-ai'],['studio','Studio','/chuyen-muc/studio'],
    ['bao-mat','Bảo mật','/chuyen-muc/bao-mat'],['huong-dan','Hướng dẫn','/chuyen-muc/huong-dan']
  ];
  var wrap=document.querySelector('.wrap');
  if(wrap&&!document.querySelector('body>.catbar')){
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
  document.querySelectorAll('body>.related,main>.related,.wrap>.related').forEach(function(x,i){if(i)x.remove();});
  if(main&&!document.querySelector('.related')){
    var sec=document.createElement('section');sec.className='related';sec.setAttribute('aria-label','Đọc tiếp');
    sec.innerHTML='<h2>Đọc tiếp</h2><div class="related-list">'+items.map(function(x){
      var sl=x[1].split('/').filter(Boolean).pop();
      var isArticle=x[1].indexOf('/bai-viet/')===0;
      var thumb=isArticle?'<img src="https://voice.vemaybaynhauyen.com/news-media/cover-'+sl+'.jpg?v=20261212-img2" alt="" loading="lazy" width="1200" height="675">':'<span class="related-mark" aria-hidden="true">›</span>';
      return '<a class="related-item" href="'+x[1]+'">'+thumb+'<span class="related-copy"><strong>'+x[0]+'</strong></span></a>';
    }).join('')+'</div>';
    var comments=document.querySelector('.dmh-comments');
    if(comments)comments.insertAdjacentElement('beforebegin',sec);else main.insertAdjacentElement('afterend',sec);
    fetch('https://voice.vemaybaynhauyen.com/api/news/articles?limit=30',{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(d){if(!d)return;var map={};d.articles.forEach(function(a){map[a.slug]=a.publish_at||a.created_at;});sec.querySelectorAll('a').forEach(function(a){var sl=a.getAttribute('href').split('/').pop();if(map[sl]){var sm=document.createElement('small');sm.textContent=new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Saigon'}).format(new Date(map[sl]*1000));(a.querySelector('.related-copy')||a).appendChild(sm);}});}).catch(function(){});
  }
})();

/* PERMALINK 14/12/2026: article links stay on www as /bai-viet/<slug>.html */
(function(){
  function fix(a){
    var h=a.getAttribute('href')||'';
    var m=h.match(/^(?:https?:\/\/voice\.vemaybaynhauyen\.com)?\/bai-viet\/doc\?slug=([a-z0-9-]+)/);
    if(m){a.setAttribute('href','/bai-viet/'+m[1]+'.html');return;}
    m=h.match(/^(?:https?:\/\/www\.vemaybaynhauyen\.com)?(\/bai-viet\/[a-z0-9][a-z0-9-]*?)(\.html)?([#?].*)?$/);
    if(m&&m[1]!=='/bai-viet/doc')a.setAttribute('href',m[1]+'.html'+(m[3]||''));
  }
  function run(){document.querySelectorAll('a[href*="/bai-viet/"]').forEach(fix);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
  new MutationObserver(run).observe(document.documentElement,{childList:true,subtree:true});
})();
