export const config = { name: "nai" };
export default {
  async fetch() {
    return new Response(null, {status: 410, headers: {"Cache-Control": "no-store"}});
  }
};
