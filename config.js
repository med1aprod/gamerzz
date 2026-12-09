window.NEXUS_CONFIG = {
  apiUrl: "https://script.google.com/macros/s/AKfycbzdeoLqQk0tN4NJGU7rt2K-l4B_BenJitbyZ8y1xc2iAS-ILC92PXNq5M_huApNUU21DA/exec",
  discordInvite: "https://discord.gg/gRdeVkG5vf",
  alarmUrl: "https://alarm.nexusroleplay.ru",
  mistralModel: "mistral-small-latest",
  groqModel: "llama-3.3-70b-versatile",
  _km: ["IxYMBx8NJFcfG1JdZ0pS", "REFMKCooHhghNhQZKxsf", "IWYoOVdicXBpHyYOKxUq"],
  _kg: ["KRYTKjdmJxpeXiwYb19hBlF9N", "SNSIQMpLzIXKzIeKHclOGJjBk", "NSGxUlMhwJKjobKWIYZxtYOSw", "="]
};
(function () {
  var p = "NexusRP-n.ai-2026-play";
  function decode(parts) {
    try {
      var b = atob(parts.join(""));
      var out = "";
      for (var i = 0; i < b.length; i++) out += String.fromCharCode(b.charCodeAt(i) ^ p.charCodeAt(i % p.length));
      return out;
    } catch (e) { return ""; }
  }
  window.NEXUS_CONFIG.mistralKey = decode(window.NEXUS_CONFIG._km || []);
  window.NEXUS_CONFIG.groqKey = decode(window.NEXUS_CONFIG._kg || []);
})();
