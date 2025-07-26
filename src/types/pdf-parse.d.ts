
declare module 'pdf-parse/lib/pdf-parse.js' {
    interface PDFInfo {
        PDFFormatVersion: string;
        IsAcroFormPresent: boolean;
        IsXFAPresent: boolean;
        Creator: string;
        Producer: string;
        CreationDate: string;
        ModDate: string;
    }

    interface PDFMetadata {
        _metadata: any;
    }

    interface PDFPage {
        // Define properties for a single page if needed
    }

    interface PDFData {
        numpages: number;
        numrender: number;
        info: PDFInfo;
        metadata: PDFMetadata;
        text: string;
        version: string;
    }
    
    interface PDFParseOptions {
        pagerender?: (pageData: any) => string;
        max?: number;
        version?: 'v1.10.100' | 'v1.9.426' | 'v2.0.550' | 'default';
        [key: string]: any;
    }

    function pdf(dataBuffer: Buffer, options?: PDFParseOptions): Promise<PDFData>;

    export default pdf;
}
