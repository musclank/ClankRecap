declare module "vanta/dist/vanta.net.min" {
  type VantaNetOptions = {
    el: HTMLElement;
    THREE: typeof import("three");
    [key: string]: unknown;
  };
  const NET: (options: VantaNetOptions) => { destroy: () => void };
  export default NET;
}
