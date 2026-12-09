window.NEXUS_ROLE_ICONS=window.NEXUS_ROLE_ICONS||{};
['owner','coo','dev','board','pr'].forEach(function(k){
  var s=document.createElement('script');
  s.src='/role-icons/i-'+k+'.js';
  s.async=false;
  document.head.appendChild(s);
});
