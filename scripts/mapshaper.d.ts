// mapshaper لا ينشر أنواع TypeScript. هذا ما يستخدمه scripts/build-world-map.ts منه فقط.
declare module "mapshaper" {
  const mapshaper: {
    /** يشغّل أوامر mapshaper ويعيد الملفات الناتجة في الذاكرة، بمفتاح اسم الملف. المدخلات اختيارية من الذاكرة أيضاً. */
    applyCommands(commands: string, input?: Record<string, string>): Promise<Record<string, string | Buffer>>;
  };
  export default mapshaper;
}
