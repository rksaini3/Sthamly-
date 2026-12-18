// Bundle mein lee jaane wali asset files ke types. wrangler.toml ke [[rules]] se milte hain.
declare module "*.ttf" {
  const data: ArrayBuffer;
  export default data;
}
