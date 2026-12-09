window.NEXUS_ROLE_ICONS=window.NEXUS_ROLE_ICONS||{};
(function(){
  var files=['/role-icons/i-owner.js','/role-icons/i-rest-a.js','/role-icons/i-rest-b.js'];
  var i=0;
  function next(){
    if(i>=files.length) return;
    var s=document.createElement('script');
    s.src=files[i++];
    s.async=false;
    s.onload=s.onerror=next;
    document.head.appendChild(s);
  }
  next();
})();
