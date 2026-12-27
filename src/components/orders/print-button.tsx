"use client";

import { Button } from "@/components/ui/button";

/** The browser's own print window can also save the page as a PDF. */
export const PrintButton = () => <Button className="mt-8" data-print="no" onClick={() => window.print()}>Print or save as PDF</Button>;
