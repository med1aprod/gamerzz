(function(){
  window.NEXUS_ROLE_ICONS = window.NEXUS_ROLE_ICONS || {};
  function load(src, next){
    var s = document.createElement('script');
    s.src = src;
    s.onload = next || function(){};
    s.onerror = next || function(){};
    document.head.appendChild(s);
  }
  load('/role-icons/part1.js', function(){ load('/role-icons/part2.js'); });
})();
