
declare module 'vcf' {
  class VCard {
    constructor();
    set(key: string, value: string | string[], params?: Record<string, string>): void;
    toString(): string;
    toJCard(): any;
    fromJCard(jcard: any): void;
    validate(): boolean;
    // Add other methods as needed
  }
  export default VCard;
}
