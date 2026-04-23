/* //Mermaid code running
import { Component, HostListener, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { AppService } from '../../app.service';
import { HttpClient } from '@angular/common/http'; 
import { firstValueFrom } from 'rxjs'; 

@Component({
  selector: 'app-design-document',
  templateUrl: './design-document.component.html',
  styleUrls: ['./design-document.component.scss']
})
export class DesignDocumentComponent implements OnInit {
  data: any = null;
  activeTab: 'documents' | 'requirements' | 'editor' = 'documents';
  isLoading = false;
  isBrExpanded = true;
  
  generatedDocData: any = null;
  existingDocuments: any[] = []; 

  isDirty = false;
originalEditorContent = '';
isEditorActive = false;

  constructor(
    private router: Router, 
    private location: Location,
    private appService: AppService,
    private http: HttpClient // [3] Inject HttpClient
  ) {
    const nav = this.router.getCurrentNavigation();
    if (nav?.extras.state && nav.extras.state['hierarchyData']) {
      this.data = nav.extras.state['hierarchyData'];
      this.initializeSelection(); 
      this.activeTab = 'requirements';
    }
  }

  @HostListener('window:beforeunload', ['$event'])
unloadNotification($event: any) {
  if (this.isDirty) {
    $event.returnValue = true; // Shows the standard browser "Leave site?" prompt
  }
}

  ngOnInit(): void {
    this.loadDocumentHistory();
  }

  // goBack() {
  //   this.location.back();
  // }


  goBack() {
    if (this.isDirty) {
      const saveBeforeLeaving = confirm("Save changes before going back?");
      if (saveBeforeLeaving) {
        this.onSaveDocument();
        return;
      }
      const discard = confirm("Discard changes and go back?");
      if (!discard) return;
    }
    this.location.back();
  }

  // switchTab(tab: 'documents' | 'requirements' | 'editor') {
  //   this.activeTab = tab;
  // }


  switchTab(tab: 'documents' | 'requirements' | 'editor') {
    // If moving AWAY from editor and there are unsaved changes
    if (this.activeTab === 'editor' && this.isDirty && tab !== 'editor') {
      const response = confirm("You have unsaved changes. Would you like to save them before leaving?");
      
      if (response) {
        this.onSaveDocument(); // This will save and then move to 'documents'
        return; 
      } else {
        const discard = confirm("Are you sure you want to discard your changes?");
        if (!discard) return; // User cancelled the discard, stay on editor
      }
    }
  
    // Normal tab switching
    this.activeTab = tab;
    this.isDirty = false; // Reset flag when moving to a new context
  }


  async processSecureHtml(rawHtml: string): Promise<string> {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, 'text/html');
    const images = doc.querySelectorAll('img');

    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      const src = img.getAttribute('src');

      // Only intercept images pointing to our secure API
      if (src && src.includes('/api/view-image/')) {
        try {
          // 1. Save original path so we can revert it when saving
          img.setAttribute('data-original-src', src);
          
          // 2. Fetch image using HttpClient (AuthInterceptor adds token)
          const blob = await firstValueFrom(this.http.get(src, { responseType: 'blob' }));
          
          // 3. Create local URL
          const objectUrl = URL.createObjectURL(blob);
          img.src = objectUrl;
        } catch (err) {
          console.error('Failed to load secure image:', src, err);
        }
      }
    }
    // Return the string (The Pipe in HTML will handle trust/sanitization)
    return doc.body.innerHTML;
  }

  revertSecureHtml(htmlContent: string): string {
    if (!htmlContent || !htmlContent.includes('data-original-src')) return htmlContent;

    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, 'text/html');
    const images = doc.querySelectorAll('img');
    
    for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const originalSrc = img.getAttribute('data-original-src');
        if (originalSrc) {
            img.src = originalSrc; // Revert to /api/view-image/...
            img.removeAttribute('data-original-src');
        }
    }
    return doc.body.innerHTML;
  }


  loadDocumentHistory() {
    this.appService.listDesignDocuments().subscribe({
      next: (docs: any[]) => {
        this.existingDocuments = docs.map((d: any) => ({
          id: d.doc_id,
          title: d.doc_title,
          project: d.project_name,
          br_id: d.br_id,
          version: d.latest_version,
          date: d.created_date,
          html_file: d.current_html_file, 
          docx_filename: d.current_docx_file,
          selections: d.selections || [] 
        }));
      },
      error: (err) => console.error("Failed to load history", err)
    });
  }

  // --- OPEN DOCUMENT (UPDATED) ---
  openDocument(doc: any) {
    console.log("Opening document:", doc);
    
    if (!doc.html_file) {
        alert("Source HTML file path is missing.");
        return;
    }

    this.isLoading = true;

    // 1. Fetch HTML Content for Editor
    this.appService.viewHtmlContent(doc.html_file).subscribe({
      next: async (content: string) => { 
        
        // [4] PROCESS IMAGES BEFORE DISPLAY
        const safeContent = await this.processSecureHtml(content);

        this.generatedDocData = {
          document_title: doc.title,
          introduction: safeContent, // Use processed content
          doc_id: String(doc.id)
        };

        // 2. Fetch Hierarchy & Restore Checkboxes
        if (doc.br_id) {
            this.appService.getRequirementsHierarchy(doc.br_id).subscribe({
                next: (hierarchyData) => {
                    this.data = hierarchyData;
                    this.restoreSelection(doc.selections); 
                },
                error: (err) => console.error("Failed to load hierarchy:", err)
            });
        }

        this.isLoading = false;
        this.activeTab = 'editor';
      },
      error: (error: any) => {
        this.isLoading = false;
        console.error("Error opening HTML:", error);
        alert("Could not load document text.");
      }
    });
  }

  downloadDocument(doc: any) {
    if (!doc.docx_filename) {
      alert("DOCX file not available.");
      return;
    }
    
    this.appService.downloadDesignDocument(doc.docx_filename).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.docx_filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      },
      error: (err) => alert("Failed to download file.")
    });
  }

  initializeSelection() {
    if (this.data && this.data.fr) {
      this.data.fr.forEach((fr: any) => {
        fr.selected = true; 
        if (fr.us) fr.us.forEach((us: any) => us.selected = true);
      });
    }
  }

  restoreSelection(savedSelections: any[]) {
    if (!this.data || !this.data.fr) return;

    this.data.fr.forEach((fr: any) => {
      fr.selected = false;
      if (fr.us) fr.us.forEach((us: any) => us.selected = false);
    });

    if (!savedSelections || savedSelections.length === 0) return;

    savedSelections.forEach((sel: any) => {
        const fr = this.data.fr.find((f: any) => f.id === sel.fr_id);
        if (fr) {
            fr.selected = true;
            fr.isExpanded = true;
            if (sel.us_ids && fr.us) {
                sel.us_ids.forEach((savedUsId: string) => {
                    const us = fr.us.find((u: any) => (u.id || u._id) === savedUsId);
                    if (us) us.selected = true;
                });
            }
        }
    });
  }

  toggleBR() { this.isBrExpanded = !this.isBrExpanded; }
  toggleFR(fr: any) { fr.isExpanded = !fr.isExpanded; }
  toggleUS(us: any) { us.isExpanded = !us.isExpanded; }

  toggleSelectFR(fr: any, event: any) {
    fr.selected = event.checked; 
    if (fr.us) fr.us.forEach((us: any) => us.selected = event.checked);
  }

  toggleSelectUS(us: any, event: any) {
    us.selected = event.checked;
  }

  onGenerateDocument() {
    const selectedItems = this.data.fr
      .filter((fr: any) => fr.selected)
      .map((fr: any) => ({
        fr_id: fr.id,
        us_ids: fr.us ? fr.us.filter((u: any) => u.selected).map((u: any) => u.id || u._id) : []
      }));

    if (selectedItems.length === 0) {
      alert("Please select at least one requirement.");
      return;
    }

    this.isLoading = true;
    const payload = {
      project_name: this.data.Project,
      br_id: this.data.BR.id,
      title: `TDD - ${this.data.Project}`,
      selections: selectedItems
    };

    this.appService.createDesignDocument(payload).subscribe({
      next: async (response: any) => { 
        
        // [5] PROCESS IMAGES BEFORE DISPLAY
        const safeContent = await this.processSecureHtml(response.design_content);

        this.generatedDocData = {
          document_title: payload.title,
          introduction: safeContent, // Use processed content
          doc_id: String(response.doc_id)
        };
        this.isLoading = false;
        this.loadDocumentHistory();
        this.activeTab = 'editor';
      },
      error: (err: any) => {
        this.isLoading = false;
        alert("Failed to generate document.");
      }
    });
  }

  onSaveDocument() {
    // 1. Check if the user is still typing in the editor
    if (this.isEditorActive) {
      alert("Please click the '💾 Save' button inside the document editor first to apply your changes.");
      return; // Stop the execution
    }
  
    // 2. Standard validation
    if (!this.generatedDocData?.doc_id) return;
    this.isLoading = true;
  
    // 3. Revert Blobs and proceed to API
    const cleanContent = this.revertSecureHtml(this.generatedDocData.introduction);
  
    const payload = {
        doc_id: this.generatedDocData.doc_id,
        updated_content: cleanContent
    };
    
    this.appService.updateDesignDocument(payload).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        this.isDirty = false;
        this.loadDocumentHistory();
        this.activeTab = 'documents'; // Go to list
      },
      error: () => {
        this.isLoading = false;
        alert("Failed to save changes to the server.");
      }
    });
  }

  handleEditorUpdate(newHtml: string) {
    if (this.generatedDocData) {
      // If the content is different from what we started with, mark as dirty
      this.isDirty = newHtml !== this.originalEditorContent;
      this.generatedDocData.introduction = newHtml;
    }
  }

  deleteDocument(doc: any) {
    // 1. Safety Check: Verify we have a valid ID
    const docId = doc.id || doc.doc_id; 
    if (!docId) {
      alert("Error: Document ID not found.");
      return;
    }
  
    // 2. Confirmation Dialog
    const confirmDelete = confirm(`Are you sure you want to delete "${doc.title}"?`);
    
    if (confirmDelete) {
      this.isLoading = true;
      
      this.appService.deleteDesignDocument(String(docId)).subscribe({
        next: (res: any) => {
          this.isLoading = false;
          // 3. Refresh the list from the server
          this.loadDocumentHistory();
          
          // 4. UI Cleanup: Clear the editor if the deleted doc was open
          if (this.generatedDocData?.doc_id === String(docId)) {
            this.generatedDocData = null;
            this.isDirty = false;
          }
          
          // alert("Deleted successfully.");
        },
        error: (err) => {
          this.isLoading = false;
          console.error("Delete failed", err);
          
          // Display backend error (like "Access Denied") if available
          const message = err.error?.error || "Server rejected the delete request (405). Check the URL and CORS.";
          alert(message);
        }
      });
    }
  }
}
*/






/*
//Testing code
import { Component, HostListener, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { AppService } from '../../app.service';
import { HttpClient } from '@angular/common/http'; 
import { firstValueFrom } from 'rxjs'; 

@Component({
  selector: 'app-design-document',
  templateUrl: './design-document.component.html',
  styleUrls: ['./design-document.component.scss']
})
export class DesignDocumentComponent implements OnInit {
  data: any = null;
  activeTab: 'documents' | 'requirements' | 'editor' = 'documents';
  isLoading = false;
  isBrExpanded = true;
  
  generatedDocData: any = null;
  existingDocuments: any[] = []; 

  // --- State Management ---
  isDirty = false;             // Track if content changed
  isEditorActive = false;      // Track if child is in "Edit Mode"
  originalEditorContent = '';  // For change comparison

  constructor(
    private router: Router, 
    private location: Location,
    private appService: AppService,
    private http: HttpClient
  ) {
    const nav = this.router.getCurrentNavigation();
    if (nav?.extras.state && nav.extras.state['hierarchyData']) {
      this.data = nav.extras.state['hierarchyData'];
      this.initializeSelection(); 
      this.activeTab = 'requirements';
    }
  }

  // Prevent accidental browser refresh/close
  @HostListener('window:beforeunload', ['$event'])
  unloadNotification($event: any) {
    if (this.isDirty) {
      $event.returnValue = true;
    }
  }

  ngOnInit(): void {
    this.loadDocumentHistory();
  }


  goBack() {
    if (this.isDirty) {
      const saveBeforeLeaving = confirm("You have unsaved changes. Save before going back?");
      if (saveBeforeLeaving) {
        this.onSaveDocument();
        return;
      }
      const discard = confirm("Discard changes and go back?");
      if (!discard) return;
    }
    this.location.back();
  }

 
  switchTab(tab: 'documents' | 'requirements' | 'editor') {
    if (this.activeTab === 'editor' && this.isDirty && tab !== 'editor') {
      const response = confirm("You have unsaved changes in the editor. Save before leaving?");
      
      if (response) {
        this.onSaveDocument(); 
        return; 
      } else {
        const discard = confirm("Are you sure you want to discard your changes?");
        if (!discard) return; 
      }
    }
    this.activeTab = tab;
    this.isDirty = false;
  }

  
  handleEditorUpdate(newHtml: string) {
    if (this.generatedDocData) {
      this.isDirty = true;
      this.generatedDocData.introduction = newHtml;
    }
  }

 
  onSaveDocument() {
    // 1. Block if user hasn't clicked "Save" inside the editor component
    if (this.isEditorActive) {
      alert("Please click the '💾 Save' button inside the document editor first to apply your changes.");
      return;
    }

    if (!this.generatedDocData?.doc_id) return;
    this.isLoading = true;

    // 2. Cleanup: Convert Blobs back to API paths
    const cleanContent = this.revertSecureHtml(this.generatedDocData.introduction);

    const payload = {
        doc_id: this.generatedDocData.doc_id,
        updated_content: cleanContent
    };
    
    this.appService.updateDesignDocument(payload).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        this.isDirty = false;
        this.loadDocumentHistory();
        this.activeTab = 'documents'; // Redirect to list
      },
      error: (err) => {
        this.isLoading = false;
        console.error("Save failed", err);
        alert("Failed to save changes to the server.");
      }
    });
  }

 
  revertSecureHtml(htmlContent: string): string {
    if (!htmlContent) return htmlContent;
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, 'text/html');
    const images = doc.querySelectorAll('img');
    
    for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const originalSrc = img.getAttribute('data-original-src');
        if (originalSrc) {
            img.src = originalSrc;
            img.removeAttribute('data-original-src');
        }
    }
    return doc.body.innerHTML;
  }


  async processSecureHtml(rawHtml: string): Promise<string> {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, 'text/html');
    const images = doc.querySelectorAll('img');

    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      const src = img.getAttribute('src');

      // Skip draw.io diagrams (Base64)
      if (img.classList.contains('drawio-diagram')) continue;

      if (src && src.includes('/api/view-image/')) {
        try {
          img.setAttribute('data-original-src', src);
          const blob = await firstValueFrom(this.http.get(src, { responseType: 'blob' }));
          const objectUrl = URL.createObjectURL(blob);
          img.src = objectUrl;
        } catch (err) {
          console.error('Failed to load secure image:', src, err);
        }
      }
    }
    return doc.body.innerHTML;
  }

  loadDocumentHistory() {
    this.appService.listDesignDocuments().subscribe({
      next: (docs: any[]) => {
        this.existingDocuments = docs.map((d: any) => ({
          id: d.doc_id,
          title: d.doc_title,
          project: d.project_name,
          br_id: d.br_id,
          version: d.latest_version,
          date: d.created_date,
          html_file: d.current_html_file, 
          docx_filename: d.current_docx_file,
          selections: d.selections || [] 
        }));
      },
      error: (err) => console.error("Failed to load history", err)
    });
  }

  openDocument(doc: any) {
    if (!doc.html_file) {
        alert("Source HTML file path is missing.");
        return;
    }
    this.isLoading = true;
    this.appService.viewHtmlContent(doc.html_file).subscribe({
      next: async (content: string) => { 
        const safeContent = await this.processSecureHtml(content);
        this.generatedDocData = {
          document_title: doc.title,
          introduction: safeContent,
          doc_id: String(doc.id)
        };

        if (doc.br_id) {
            this.appService.getRequirementsHierarchy(doc.br_id).subscribe({
                next: (hierarchyData) => {
                    this.data = hierarchyData;
                    this.restoreSelection(doc.selections); 
                }
            });
        }
        this.isLoading = false;
        this.activeTab = 'editor';
      },
      error: (error: any) => {
        this.isLoading = false;
        alert("Could not load document text.");
      }
    });
  }

  downloadDocument(doc: any) {
    if (!doc.docx_filename) {
      alert("DOCX file not available.");
      return;
    }
    this.appService.downloadDesignDocument(doc.docx_filename).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.docx_filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      },
      error: (err) => alert("Failed to download file.")
    });
  }

  initializeSelection() {
    if (this.data && this.data.fr) {
      this.data.fr.forEach((fr: any) => {
        fr.selected = true; 
        if (fr.us) fr.us.forEach((us: any) => us.selected = true);
      });
    }
  }

  restoreSelection(savedSelections: any[]) {
    if (!this.data || !this.data.fr) return;
    this.data.fr.forEach((fr: any) => {
      fr.selected = false;
      if (fr.us) fr.us.forEach((us: any) => us.selected = false);
    });
    if (!savedSelections || savedSelections.length === 0) return;
    savedSelections.forEach((sel: any) => {
        const fr = this.data.fr.find((f: any) => f.id === sel.fr_id);
        if (fr) {
            fr.selected = true;
            fr.isExpanded = true;
            if (sel.us_ids && fr.us) {
                sel.us_ids.forEach((savedUsId: string) => {
                    const us = fr.us.find((u: any) => (u.id || u._id) === savedUsId);
                    if (us) us.selected = true;
                });
            }
        }
    });
  }

  toggleBR() { this.isBrExpanded = !this.isBrExpanded; }
  toggleFR(fr: any) { fr.isExpanded = !fr.isExpanded; }
  toggleUS(us: any) { us.isExpanded = !us.isExpanded; }
  toggleSelectFR(fr: any, event: any) {
    fr.selected = event.checked; 
    if (fr.us) fr.us.forEach((us: any) => us.selected = event.checked);
  }
  toggleSelectUS(us: any, event: any) { us.selected = event.checked; }

  onGenerateDocument() {
    const selectedItems = this.data.fr
      .filter((fr: any) => fr.selected)
      .map((fr: any) => ({
        fr_id: fr.id,
        us_ids: fr.us ? fr.us.filter((u: any) => u.selected).map((u: any) => u.id || u._id) : []
      }));

    if (selectedItems.length === 0) {
      alert("Please select at least one requirement.");
      return;
    }

    this.isLoading = true;
    const payload = {
      project_name: this.data.Project,
      br_id: this.data.BR.id,
      title: `TDD - ${this.data.Project}`,
      selections: selectedItems
    };

    this.appService.createDesignDocument(payload).subscribe({
      next: async (response: any) => { 
        const safeContent = await this.processSecureHtml(response.design_content);
        this.generatedDocData = {
          document_title: payload.title,
          introduction: safeContent,
          doc_id: String(response.doc_id)
        };
        this.isLoading = false;
        this.loadDocumentHistory();
        this.activeTab = 'editor';
      },
      error: (err: any) => {
        this.isLoading = false;
        alert("Failed to generate document.");
      }
    });
  }

  // design-document.component.ts

deleteDocument(doc: any) {
  // 1. Safety Check: Verify we have a valid ID
  const docId = doc.id || doc.doc_id; 
  if (!docId) {
    alert("Error: Document ID not found.");
    return;
  }

  // 2. Confirmation Dialog
  const confirmDelete = confirm(`Are you sure you want to delete "${doc.title}"?`);
  
  if (confirmDelete) {
    this.isLoading = true;
    
    this.appService.deleteDesignDocument(String(docId)).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        // 3. Refresh the list from the server
        this.loadDocumentHistory();
        
        // 4. UI Cleanup: Clear the editor if the deleted doc was open
        if (this.generatedDocData?.doc_id === String(docId)) {
          this.generatedDocData = null;
          this.isDirty = false;
        }
        
        // alert("Deleted successfully.");
      },
      error: (err) => {
        this.isLoading = false;
        console.error("Delete failed", err);
        
        // Display backend error (like "Access Denied") if available
        const message = err.error?.error || "Server rejected the delete request (405). Check the URL and CORS.";
        alert(message);
      }
    });
  }
}
}
*/







/*
import { Component, HostListener, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { AppService } from '../../app.service';
import { HttpClient } from '@angular/common/http'; 
import { firstValueFrom } from 'rxjs'; 

@Component({
  selector: 'app-design-document',
  templateUrl: './design-document.component.html',
  styleUrls: ['./design-document.component.scss']
})
export class DesignDocumentComponent implements OnInit {
  data: any = null;
  activeTab: 'documents' | 'requirements' | 'editor' = 'documents';
  isLoading = false;
  isBrExpanded = true;
  
  generatedDocData: any = null;
  existingDocuments: any[] = []; 

  // --- State Management ---
  isDirty = false;             // Track if content changed
  isEditorActive = false;      // Track if child is in "Edit Mode"
  originalEditorContent = '';  // For change comparison

  constructor(
    private router: Router, 
    private location: Location,
    private appService: AppService,
    private http: HttpClient
  ) {
    const nav = this.router.getCurrentNavigation();
    if (nav?.extras.state && nav.extras.state['hierarchyData']) {
      this.data = nav.extras.state['hierarchyData'];
      this.initializeSelection(); 
      this.activeTab = 'requirements';
    }
  }

  // Prevent accidental browser refresh/close
  @HostListener('window:beforeunload', ['$event'])
  unloadNotification($event: any) {
    if (this.isDirty) {
      $event.returnValue = true;
    }
  }

  ngOnInit(): void {
    this.loadDocumentHistory();
  }


  goBack() {
    if (this.isDirty) {
      const saveBeforeLeaving = confirm("You have unsaved changes. Save before going back?");
      if (saveBeforeLeaving) {
        this.onSaveDocument();
        return;
      }
      const discard = confirm("Discard changes and go back?");
      if (!discard) return;
    }
    this.location.back();
  }

 
  switchTab(tab: 'documents' | 'requirements' | 'editor') {
    if (this.activeTab === 'editor' && this.isDirty && tab !== 'editor') {
      const response = confirm("You have unsaved changes in the editor. Save before leaving?");
      
      if (response) {
        this.onSaveDocument(); 
        return; 
      } else {
        const discard = confirm("Are you sure you want to discard your changes?");
        if (!discard) return; 
      }
    }
    this.activeTab = tab;
    this.isDirty = false;
  }

  
  handleEditorUpdate(newHtml: string) {
    if (this.generatedDocData) {
      this.isDirty = true;
      this.generatedDocData.introduction = newHtml;
    }
  }

 
  onSaveDocument() {
    // 1. Block if user hasn't clicked "Save" inside the editor component
    if (this.isEditorActive) {
      alert("Please click the '💾 Save' button inside the document editor first to apply your changes.");
      return;
    }

    if (!this.generatedDocData?.doc_id) return;
    this.isLoading = true;

    // 2. Cleanup: Convert Blobs back to API paths
    const cleanContent = this.revertSecureHtml(this.generatedDocData.introduction);

    const payload = {
        doc_id: this.generatedDocData.doc_id,
        updated_content: cleanContent
    };
    
    this.appService.updateDesignDocument(payload).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        this.isDirty = false;
        this.loadDocumentHistory();
        this.activeTab = 'documents'; // Redirect to list
      },
      error: (err) => {
        this.isLoading = false;
        console.error("Save failed", err);
        alert("Failed to save changes to the server.");
      }
    });
  }

 
  revertSecureHtml(htmlContent: string): string {
    if (!htmlContent) return htmlContent;
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, 'text/html');
    const images = doc.querySelectorAll('img');
    
    for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const originalSrc = img.getAttribute('data-original-src');
        if (originalSrc) {
            img.src = originalSrc;
            img.removeAttribute('data-original-src');
        }
    }
    return doc.body.innerHTML;
  }


  // async processSecureHtml(rawHtml: string): Promise<string> {
  //   const parser = new DOMParser();
  //   const doc = parser.parseFromString(rawHtml, 'text/html');
  //   const images = doc.querySelectorAll('img');

  //   for (let i = 0; i < images.length; i++) {
  //     const img = images[i];
  //     const src = img.getAttribute('src');

  //     // Skip draw.io diagrams (Base64)
  //     if (img.classList.contains('drawio-diagram')) continue;

  //     if (src && src.includes('/api/view-image/')) {
  //       try {
  //         img.setAttribute('data-original-src', src);
  //         const blob = await firstValueFrom(this.http.get(src, { responseType: 'blob' }));
  //         const objectUrl = URL.createObjectURL(blob);
  //         img.src = objectUrl;
  //       } catch (err) {
  //         console.error('Failed to load secure image:', src, err);
  //       }
  //     }
  //   }
  //   return doc.body.innerHTML;
  // }

  async processSecureHtml(rawHtml: string): Promise<string> {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, 'text/html');
    const images = doc.querySelectorAll('img');
  
    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      const src = img.getAttribute('src');
  
      // SKIP: 1. Draw.io diagrams, 2. Existing Base64 data, 3. Standard placeholders
      if (img.classList.contains('drawio-diagram') || src?.startsWith('data:')) {
        continue;
      }
  
      // ONLY fetch if it's a server-side path pointing to view-image
      if (src && src.includes('/api/view-image/')) {
        try {
          img.setAttribute('data-original-src', src);
          const blob = await firstValueFrom(this.http.get(src, { responseType: 'blob' }));
          img.src = URL.createObjectURL(blob);
        } catch (err) {
          console.error('Failed to load secure image:', src, err);
        }
      }
    }
    return doc.body.innerHTML;
  }

  loadDocumentHistory() {
    this.appService.listDesignDocuments().subscribe({
      next: (docs: any[]) => {
        this.existingDocuments = docs.map((d: any) => ({
          id: d.doc_id,
          title: d.doc_title,
          project: d.project_name,
          br_id: d.br_id,
          version: d.latest_version,
          date: d.created_date,
          html_file: d.current_html_file, 
          docx_filename: d.current_docx_file,
          selections: d.selections || [] 
        }));
      },
      error: (err) => console.error("Failed to load history", err)
    });
  }

  openDocument(doc: any) {
    if (!doc.html_file) {
        alert("Source HTML file path is missing.");
        return;
    }
    this.isLoading = true;
    this.appService.viewHtmlContent(doc.html_file).subscribe({
      next: async (content: string) => { 
        const safeContent = await this.processSecureHtml(content);
        this.generatedDocData = {
          document_title: doc.title,
          introduction: safeContent,
          doc_id: String(doc.id)
        };

        if (doc.br_id) {
            this.appService.getRequirementsHierarchy(doc.br_id).subscribe({
                next: (hierarchyData) => {
                    this.data = hierarchyData;
                    this.restoreSelection(doc.selections); 
                }
            });
        }
        this.isLoading = false;
        this.activeTab = 'editor';
      },
      error: (error: any) => {
        this.isLoading = false;
        alert("Could not load document text.");
      }
    });
  }

  downloadDocument(doc: any) {
    if (!doc.docx_filename) {
      alert("DOCX file not available.");
      return;
    }
    this.appService.downloadDesignDocument(doc.docx_filename).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.docx_filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      },
      error: (err) => alert("Failed to download file.")
    });
  }

  initializeSelection() {
    if (this.data && this.data.fr) {
      this.data.fr.forEach((fr: any) => {
        fr.selected = true; 
        if (fr.us) fr.us.forEach((us: any) => us.selected = true);
      });
    }
  }

  restoreSelection(savedSelections: any[]) {
    if (!this.data || !this.data.fr) return;
    this.data.fr.forEach((fr: any) => {
      fr.selected = false;
      if (fr.us) fr.us.forEach((us: any) => us.selected = false);
    });
    if (!savedSelections || savedSelections.length === 0) return;
    savedSelections.forEach((sel: any) => {
        const fr = this.data.fr.find((f: any) => f.id === sel.fr_id);
        if (fr) {
            fr.selected = true;
            fr.isExpanded = true;
            if (sel.us_ids && fr.us) {
                sel.us_ids.forEach((savedUsId: string) => {
                    const us = fr.us.find((u: any) => (u.id || u._id) === savedUsId);
                    if (us) us.selected = true;
                });
            }
        }
    });
  }

  toggleBR() { this.isBrExpanded = !this.isBrExpanded; }
  toggleFR(fr: any) { fr.isExpanded = !fr.isExpanded; }
  toggleUS(us: any) { us.isExpanded = !us.isExpanded; }
  toggleSelectFR(fr: any, event: any) {
    fr.selected = event.checked; 
    if (fr.us) fr.us.forEach((us: any) => us.selected = event.checked);
  }
  toggleSelectUS(us: any, event: any) { us.selected = event.checked; }

  onGenerateDocument() {
    const selectedItems = this.data.fr
      .filter((fr: any) => fr.selected)
      .map((fr: any) => ({
        fr_id: fr.id,
        us_ids: fr.us ? fr.us.filter((u: any) => u.selected).map((u: any) => u.id || u._id) : []
      }));

    if (selectedItems.length === 0) {
      alert("Please select at least one requirement.");
      return;
    }

    this.isLoading = true;
    const payload = {
      project_name: this.data.Project,
      br_id: this.data.BR.id,
      title: `TDD - ${this.data.Project}`,
      selections: selectedItems
    };

    this.appService.createDesignDocument(payload).subscribe({
      next: async (response: any) => { 
        const safeContent = await this.processSecureHtml(response.design_content);
        this.generatedDocData = {
          document_title: payload.title,
          introduction: safeContent,
          doc_id: String(response.doc_id)
        };
        this.isLoading = false;
        this.loadDocumentHistory();
        this.activeTab = 'editor';
      },
      error: (err: any) => {
        this.isLoading = false;
        alert("Failed to generate document.");
      }
    });
  }

  // design-document.component.ts

deleteDocument(doc: any) {
  // 1. Safety Check: Verify we have a valid ID
  const docId = doc.id || doc.doc_id; 
  if (!docId) {
    alert("Error: Document ID not found.");
    return;
  }

  // 2. Confirmation Dialog
  const confirmDelete = confirm(`Are you sure you want to delete "${doc.title}"?`);
  
  if (confirmDelete) {
    this.isLoading = true;
    
    this.appService.deleteDesignDocument(String(docId)).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        // 3. Refresh the list from the server
        this.loadDocumentHistory();
        
        // 4. UI Cleanup: Clear the editor if the deleted doc was open
        if (this.generatedDocData?.doc_id === String(docId)) {
          this.generatedDocData = null;
          this.isDirty = false;
        }
        
        // alert("Deleted successfully.");
      },
      error: (err) => {
        this.isLoading = false;
        console.error("Delete failed", err);
        
        // Display backend error (like "Access Denied") if available
        const message = err.error?.error || "Server rejected the delete request (405). Check the URL and CORS.";
        alert(message);
      }
    });
  }
}
}
*/










import { Component, HostListener, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { AppService } from '../../app.service';
import { HttpClient } from '@angular/common/http'; 
import { firstValueFrom } from 'rxjs'; 

@Component({
  selector: 'app-design-document',
  templateUrl: './design-document.component.html',
  styleUrls: ['./design-document.component.scss']
})
export class DesignDocumentComponent implements OnInit {
  data: any = null;
  activeTab: 'documents' | 'requirements' | 'editor' = 'documents';
  isLoading = false;
  isBrExpanded = true;
  
  generatedDocData: any = null;
  existingDocuments: any[] = []; 

  // --- State Management ---
  isDirty = false;             // Track if content changed
  isEditorActive = false;      // Track if child is in "Edit Mode"
  originalEditorContent = '';  // For change comparison

  constructor(
    private router: Router, 
    private location: Location,
    private appService: AppService,
    private http: HttpClient
  ) {
    const nav = this.router.getCurrentNavigation();
    if (nav?.extras.state && nav.extras.state['hierarchyData']) {
      this.data = nav.extras.state['hierarchyData'];
      this.initializeSelection(); 
      this.activeTab = 'requirements';
    }
  }

  // Prevent accidental browser refresh/close
  @HostListener('window:beforeunload', ['$event'])
  unloadNotification($event: any) {
    if (this.isDirty) {
      $event.returnValue = true;
    }
  }

  ngOnInit(): void {
    this.loadDocumentHistory();
  }


  goBack() {
    if (this.isDirty) {
      const saveBeforeLeaving = confirm("You have unsaved changes. Save before going back?");
      if (saveBeforeLeaving) {
        this.onSaveDocument();
        return;
      }
      const discard = confirm("Discard changes and go back?");
      if (!discard) return;
    }
    this.location.back();
  }

 
  switchTab(tab: 'documents' | 'requirements' | 'editor') {
    if (this.activeTab === 'editor' && this.isDirty && tab !== 'editor') {
      const response = confirm("You have unsaved changes in the editor. Save before leaving?");
      
      if (response) {
        this.onSaveDocument(); 
        return; 
      } else {
        const discard = confirm("Are you sure you want to discard your changes?");
        if (!discard) return; 
      }
    }
    this.activeTab = tab;
    this.isDirty = false;
  }

  
  handleEditorUpdate(newHtml: string) {
    if (this.generatedDocData) {
      this.isDirty = true;
      this.generatedDocData.introduction = newHtml;
    }
  }

 
  onSaveDocument() {
    // 1. Block if user hasn't clicked "Save" inside the editor component
    if (this.isEditorActive) {
      alert("Please click the '💾 Save' button inside the document editor first to apply your changes.");
      return;
    }

    if (!this.generatedDocData?.doc_id) return;
    this.isLoading = true;

    // 2. Cleanup: Convert Blobs back to API paths
    const cleanContent = this.revertSecureHtml(this.generatedDocData.introduction);

    const payload = {
        doc_id: this.generatedDocData.doc_id,
        updated_content: cleanContent
    };
    
    this.appService.updateDesignDocument(payload).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        this.isDirty = false;
        this.loadDocumentHistory();
        this.activeTab = 'documents'; // Redirect to list
      },
      error: (err) => {
        this.isLoading = false;
        console.error("Save failed", err);
        alert("Failed to save changes to the server.");
      }
    });
  }

 
  revertSecureHtml(htmlContent: string): string {
    if (!htmlContent) return htmlContent;
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, 'text/html');
    const images = doc.querySelectorAll('img');
    
    for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const originalSrc = img.getAttribute('data-original-src');
        if (originalSrc) {
            img.src = originalSrc;
            img.removeAttribute('data-original-src');
        }
    }
    return doc.body.innerHTML;
  }


  async processSecureHtml(rawHtml: string): Promise<string> {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, 'text/html');
    const images = doc.querySelectorAll('img');
  
    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      const src = img.getAttribute('src');
  
      // SKIP: 1. Draw.io/Mermaid diagrams, 2. Base64 data, 3. External links (mermaid.ink)
      if (img.classList.contains('drawio-diagram') || src?.startsWith('data:') || src?.startsWith('http')) {
        continue;
      }
  
      // ONLY fetch if it's a server-side path pointing to view-image
      if (src && src.includes('/api/view-image/')) {
        try {
          img.setAttribute('data-original-src', src);
          const blob = await firstValueFrom(this.http.get(src, { responseType: 'blob' }));
          img.src = URL.createObjectURL(blob);
        } catch (err) {
          console.error('Failed to load secure image:', src, err);
        }
      }
    }
    return doc.body.innerHTML;
  }

  loadDocumentHistory() {
    this.appService.listDesignDocuments().subscribe({
      next: (docs: any[]) => {
        this.existingDocuments = docs.map((d: any) => ({
          id: d.doc_id,
          title: d.doc_title,
          project: d.project_name,
          br_id: d.br_id,
          version: d.latest_version,
          date: d.created_date,
          html_file: d.current_html_file, 
          docx_filename: d.current_docx_file,
          selections: d.selections || [] 
        }));
      },
      error: (err) => console.error("Failed to load history", err)
    });
  }

  openDocument(doc: any) {
    if (!doc.html_file) {
        alert("Source HTML file path is missing.");
        return;
    }
    this.isLoading = true;
    this.appService.viewHtmlContent(doc.html_file).subscribe({
      next: async (content: string) => { 
        const safeContent = await this.processSecureHtml(content);
        this.generatedDocData = {
          document_title: doc.title,
          introduction: safeContent,
          doc_id: String(doc.id)
        };

        if (doc.br_id) {
            this.appService.getRequirementsHierarchy(doc.br_id).subscribe({
                next: (hierarchyData) => {
                    this.data = hierarchyData;
                    this.restoreSelection(doc.selections); 
                }
            });
        }
        this.isLoading = false;
        this.activeTab = 'editor';
      },
      error: (error: any) => {
        this.isLoading = false;
        alert("Could not load document text.");
      }
    });
  }

  downloadDocument(doc: any) {
    if (!doc.docx_filename) {
      alert("DOCX file not available.");
      return;
    }
    this.appService.downloadDesignDocument(doc.docx_filename).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.docx_filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      },
      error: (err) => alert("Failed to download file.")
    });
  }

  initializeSelection() {
    if (this.data && this.data.fr) {
      this.data.fr.forEach((fr: any) => {
        fr.selected = true; 
        if (fr.us) fr.us.forEach((us: any) => us.selected = true);
      });
    }
  }

  restoreSelection(savedSelections: any[]) {
    if (!this.data || !this.data.fr) return;
    this.data.fr.forEach((fr: any) => {
      fr.selected = false;
      if (fr.us) fr.us.forEach((us: any) => us.selected = false);
    });
    if (!savedSelections || savedSelections.length === 0) return;
    savedSelections.forEach((sel: any) => {
        const fr = this.data.fr.find((f: any) => f.id === sel.fr_id);
        if (fr) {
            fr.selected = true;
            fr.isExpanded = true;
            if (sel.us_ids && fr.us) {
                sel.us_ids.forEach((savedUsId: string) => {
                    const us = fr.us.find((u: any) => (u.id || u._id) === savedUsId);
                    if (us) us.selected = true;
                });
            }
        }
    });
  }

  toggleBR() { this.isBrExpanded = !this.isBrExpanded; }
  toggleFR(fr: any) { fr.isExpanded = !fr.isExpanded; }
  toggleUS(us: any) { us.isExpanded = !us.isExpanded; }
  toggleSelectFR(fr: any, event: any) {
    fr.selected = event.checked; 
    if (fr.us) fr.us.forEach((us: any) => us.selected = event.checked);
  }
  toggleSelectUS(us: any, event: any) { us.selected = event.checked; }

  onGenerateDocument() {
    // const selectedItems = this.data.fr
    //   .filter((fr: any) => fr.selected)
    //   .map((fr: any) => ({
    //     fr_id: fr.id,
    //     us_ids: fr.us ? fr.us.filter((u: any) => u.selected).map((u: any) => u.id || u._id) : []
    //   }));


    const selectedItems = this.data.fr
    .filter((fr: any) => fr.selected)
    .map((fr: any) => ({
      fr_id: fr.id,
      us_ids: fr.us 
        ? fr.us
            .filter((u: any) => u.selected)
            .map((u: any) => {
              // Log to console so you can see the actual object structure in DevTools
              console.log('User Story Object:', u); 
              // Try every possible ID variation
              return u.id || u._id || u.us_id || u.usId || u.us_id || u.jira_story_id;
            }) 
        : []
    }));

    if (selectedItems.length === 0) {
      alert("Please select at least one requirement.");
      return;
    }

    this.isLoading = true;
    const payload = {
      project_name: this.data.Project,
      br_id: this.data.BR.id,
      title: `TDD - ${this.data.Project}`,
      selections: selectedItems
    };

    this.appService.createDesignDocument(payload).subscribe({
      next: async (response: any) => { 
        const safeContent = await this.processSecureHtml(response.design_content);
        this.generatedDocData = {
          document_title: payload.title,
          introduction: safeContent,
          doc_id: String(response.doc_id)
        };
        this.isLoading = false;
        this.loadDocumentHistory();
        this.activeTab = 'editor';
      },
      error: (err: any) => {
        this.isLoading = false;
        alert("Failed to generate document.");
      }
    });
  }

  // design-document.component.ts

deleteDocument(doc: any) {
  // 1. Safety Check: Verify we have a valid ID
  const docId = doc.id || doc.doc_id; 
  if (!docId) {
    alert("Error: Document ID not found.");
    return;
  }

  // 2. Confirmation Dialog
  const confirmDelete = confirm(`Are you sure you want to delete "${doc.title}"?`);
  
  if (confirmDelete) {
    this.isLoading = true;
    
    this.appService.deleteDesignDocument(String(docId)).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        // 3. Refresh the list from the server
        this.loadDocumentHistory();
        
        // 4. UI Cleanup: Clear the editor if the deleted doc was open
        if (this.generatedDocData?.doc_id === String(docId)) {
          this.generatedDocData = null;
          this.isDirty = false;
        }
        
        // alert("Deleted successfully.");
      },
      error: (err) => {
        this.isLoading = false;
        console.error("Delete failed", err);
        
        // Display backend error (like "Access Denied") if available
        const message = err.error?.error || "Server rejected the delete request (405). Check the URL and CORS.";
        alert(message);
      }
    });
  }
}
}
