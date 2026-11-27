"use client";

import { FileText, PanelsTopLeft } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import styles from "./editor-workspace.module.css";

interface EditorLayoutProps {
  formPanel: React.ReactNode;
  previewPanel: React.ReactNode;
}

export function EditorLayout({ formPanel, previewPanel }: EditorLayoutProps) {
  return (
    <Tabs defaultValue="edit" className={styles.layout}>
      <TabsList className={styles.viewTabs} aria-label="Editor view">
        <TabsTrigger value="edit"><PanelsTopLeft aria-hidden="true" /> Edit</TabsTrigger>
        <TabsTrigger value="preview"><FileText aria-hidden="true" /> Preview</TabsTrigger>
      </TabsList>
      <TabsContent value="edit" forceMount className={`${styles.pane} ${styles.formPane}`}>
        <div className={`editor-form-surface ${styles.formContent}`}>
          {formPanel}
        </div>
      </TabsContent>
      <TabsContent value="preview" forceMount className={`${styles.pane} ${styles.previewPane}`}>
        {previewPanel}
      </TabsContent>
    </Tabs>
  );
}
