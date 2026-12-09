(function(){
  window.NEXUS_ROLE_ICONS = window.NEXUS_ROLE_ICONS || {};
  var keys = ['owner','coo','dev','board','pr'];
  keys.forEach(function(k){
    var s = document.createElement('script');
    s.src = '/role-icons/ri-' + k + '.js';
    s.async = false;
    document.head.appendChild(s);
  });
})();
