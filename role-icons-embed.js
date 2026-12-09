window.NEXUS_ROLE_ICONS=window.NEXUS_ROLE_ICONS||{};
(function(){
  function load(src, next){
    var s=document.createElement('script');
    s.src=src; s.async=false;
    s.onload=s.onerror=function(){ if(next) next(); };
    document.head.appendChild(s);
  }
  load('/role-icons/i-owner.js', function(){
    load('/role-icons/i-rest.js');
  });
})();
