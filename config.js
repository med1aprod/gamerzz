window.NEXUS_CONFIG = {
  apiUrl: "https://script.google.com/macros/s/AKfycbzdeoLqQk0tN4NJGU7rt2K-l4B_BenJitbyZ8y1xc2iAS-ILC92PXNq5M_huApNUU21DA/exec",
  discordInvite: "https://discord.gg/gRdeVkG5vf",
  alarmUrl: "https://alarm.nexusroleplay.ru",
  mistralModel: "mistral-small-latest",
  groqModel: "mistral-small-latest",
  _k: ["IxYMBx8NJFcfG1JdZ0pS", "REFMKCooHhghNhQZKxsf", "IWYoOVdicXBpHyYOKxUq"]
};
(function () {
  try {
    var p = "NexusRP-n.ai-2026-play";
    var b = atob(window.NEXUS_CONFIG._k.join(""));
    var out = "";
    for (var i = 0; i < b.length; i++) out += String.fromCharCode(b.charCodeAt(i) ^ p.charCodeAt(i % p.length));
    window.NEXUS_CONFIG.mistralKey = out;
    window.NEXUS_CONFIG.groqKey = out;
  } catch (e) {
    window.NEXUS_CONFIG.mistralKey = "";
    window.NEXUS_CONFIG.groqKey = "";
  }
})();
