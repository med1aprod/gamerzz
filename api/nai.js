module.exports = function retired(request, response) {
  response.setHeader("Cache-Control", "no-store");
  response.status(410).json({error: "Используйте локальный поиск на /my/nai/"});
};
