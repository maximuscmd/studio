
import type { Report, Work, Activity, Approval } from './schema';

// This represents a single renderable item on a page.
export type PageItem =
  | { type: 'HEADER' }
  | { type: 'CLIENT_INFO' }
  | { type: 'WORK_ENTRY_HEADER'; data: { work: Work; workIndex: number } }
  | { type: 'ACTIVITY'; data: { activity: Activity; activityIndex: number } }
  | { type: 'SIGNATURES' };

// This represents a single page, which is an array of items.
export type Page = PageItem[];

// Heuristic height estimations in "units" (e.g., mm on an A4 page)
const PAGE_HEIGHT = 297;
const TOP_MARGIN = 20;
const BOTTOM_MARGIN = 20;
const CONTENT_HEIGHT = PAGE_HEIGHT - TOP_MARGIN - BOTTOM_MARGIN;

const ITEM_HEIGHTS = {
  HEADER: 50,
  CLIENT_INFO: 50,
  WORK_ENTRY_HEADER: 60,
  ACTIVITY_HEADER: 20,
  ACTIVITY_CONTENT_LINE: 5, // Per line of text
  ACTIVITY_MIN_CONTENT: 30, // Minimum height for a content box
  ATTACHMENT_ROW: 60, // For a row of 4 attachments
  SIGNATURES: 150,
};

function estimateActivityHeight(activity: Activity): number {
  let height = ITEM_HEIGHTS.ACTIVITY_HEADER + ITEM_HEIGHTS.ACTIVITY_MIN_CONTENT;
  
  // Estimate content height based on newlines
  const lineBreaks = (activity.content.match(/\n/g) || []).length;
  height += lineBreaks * ITEM_HEIGHTS.ACTIVITY_CONTENT_LINE;

  // Estimate attachment height
  if (activity.attachments && activity.attachments.length > 0) {
    const numRows = Math.ceil(activity.attachments.length / 4);
    height += numRows * ITEM_HEIGHTS.ATTACHMENT_ROW;
  }

  return height;
}

export function generateReportPages(report: Report): Page[] {
  const pages: Page[] = [];
  let currentPage: Page = [];
  let currentPageHeight = 0;

  const startNewPage = () => {
    if (currentPage.length > 0) {
      pages.push(currentPage);
    }
    currentPage = [];
    currentPageHeight = 0;
  };
  
  const addItemToPage = (item: PageItem, height: number) => {
    if (currentPageHeight + height > CONTENT_HEIGHT) {
      startNewPage();
    }
    currentPage.push(item);
    currentPageHeight += height;
  };

  // Page 1: Header and Client Info
  addItemToPage({ type: 'HEADER' }, ITEM_HEIGHTS.HEADER);
  addItemToPage({ type: 'CLIENT_INFO' }, ITEM_HEIGHTS.CLIENT_INFO);

  // Add Work Entries
  report.works?.forEach((work, workIndex) => {
    
    // Check if the work entry header can fit, if not, new page
    if (currentPageHeight + ITEM_HEIGHTS.WORK_ENTRY_HEADER > CONTENT_HEIGHT) {
      startNewPage();
    }
    addItemToPage({ type: 'WORK_ENTRY_HEADER', data: { work, workIndex } }, ITEM_HEIGHTS.WORK_ENTRY_HEADER);

    work.activities?.forEach((activity, activityIndex) => {
      const activityHeight = estimateActivityHeight(activity);
      
      // If the entire activity block is too large for a single page, we just let it flow.
      // A more complex implementation would split the activity itself.
      // For now, we ensure it starts on a page where it has a chance to fit.
      if (currentPageHeight + activityHeight > CONTENT_HEIGHT) {
        startNewPage();
      }
      addItemToPage({ type: 'ACTIVITY', data: { activity, activityIndex } }, activityHeight);
    });
  });

  // Add Signatures page
  if (report.signature || (report.approvals && report.approvals.length > 0)) {
     if (currentPageHeight + ITEM_HEIGHTS.SIGNATURES > CONTENT_HEIGHT) {
        startNewPage();
     }
     addItemToPage({ type: 'SIGNATURES' }, ITEM_HEIGHTS.SIGNATURES);
  }

  // Push the last page if it has content
  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return pages;
}
