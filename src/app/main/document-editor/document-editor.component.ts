/*
import { Component, ElementRef, HostListener, Input, OnChanges, SimpleChanges, ViewChild, EventEmitter, Output } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser'; 

@Component({
  selector: 'app-document-editor',
  templateUrl: './document-editor.component.html',
  styleUrls: ['./document-editor.component.scss']
})

export class DocumentEditorComponent implements OnChanges {
  @Input() docData: any; 
  @ViewChild('editor', { static: false }) editorRef!: ElementRef;

  // --- State Variables ---
  isEditing = false;
  documentContent: string = ''; // <--- CHANGED TO STRING
  originalContent: string = '';
  
  // --- Draw.io Variables ---
  isDrawIoOpen = false;
  drawIoUrl: SafeResourceUrl;
  currentImageElement: HTMLImageElement | null = null;
  pendingXml: string = '';
  emptyGraphXml = '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel>';

  @Output() contentSaved = new EventEmitter<string>();
  @Output() editModeChange = new EventEmitter<boolean>();

  constructor(private sanitizer: DomSanitizer) {
    this.drawIoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      'https://embed.diagrams.net/?embed=1&ui=min&spin=1&modified=unsavedChanges&proto=json'
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['docData'] && this.docData) {
      console.log("Processing Data...");

      let finalData = this.docData;

      // 1. RESCUE STRATEGY: Check raw_content
      if (this.docData.raw_content && typeof this.docData.raw_content === 'string') {
        console.log("Attempting to parse raw_content...");
        const rescued = this.tryParseRawContent(this.docData.raw_content);
        
        if (rescued) {
          console.log("Rescue Successful!");
          finalData = rescued;
        } else {
          console.warn("Rescue Failed. Rendering raw content as fallback.");
        }
      }

      this.generateHtmlFromData(finalData);
    }
  }

  // --- ROBUST PARSER ---
  tryParseRawContent(raw: string): any {
    try {
      if (!raw) return null;

      const match = raw.match(/```(?:json)?([\s\S]*)```/);
      let candidate = match && match[1] ? match[1].trim() : raw;

      if (!match) {
        const start = raw.indexOf('{');
        const end = raw.lastIndexOf('}');
        if (start !== -1 && end !== -1) {
          candidate = raw.substring(start, end + 1);
        }
      }

      candidate = candidate.replace(/(?<!\\)\n/g, "\\n");
      candidate = candidate.replace(/(?<!\\)\t/g, "\\t");
      candidate = candidate.replace(/(?<!\\)\r/g, "");

      return JSON.parse(candidate);

    } catch (e) {
      console.error("JSON Rescue Failed:", e);
      return null;
    }
  }

  
  sanitizeJsonString(str: string): string {
    let result = '';
    let inString = false;
    let isEscaped = false;

    for (let i = 0; i < str.length; i++) {
      const char = str[i];

      if (isEscaped) {
        result += char;
        isEscaped = false;
        continue;
      }

      if (char === '\\') {
        isEscaped = true;
        result += char;
        continue;
      }

      if (char === '"') {
        inString = !inString;
        result += char;
        continue;
      }

      if (inString) {
        if (char === '\n') {
          result += '\\n'; 
        } else if (char === '\r') {
        } else if (char === '\t') {
          result += '\\t';
        } else {
          result += char;
        }
      } else {
        if (char === '\n' || char === '\r') {
          result += ' '; 
        } else {
          result += char;
        }
      }
    }
    return result;
  }

  // --- GENERATE HTML ---
  generateHtmlFromData(data: any) {
    if (!data) return;

    // Check if the data is already just a string (e.g. from existing document open)
    // If 'introduction' holds the full HTML, use it directly.
    if (typeof data.introduction === 'string' && data.introduction.trim().startsWith('<')) {
        this.documentContent = data.introduction;
        return;
    }

    const title = data.document_title || this.docData?.document_title || 'Design Document';

    let fullHtml = `
      <div class="doc-title-section">
        <h1 class="main-title">${title}</h1>
        <p class="meta-info"><strong>Status:</strong> Draft &nbsp;|&nbsp; <strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
        <hr/>
      </div>
    `;

    const sections = [
      { key: 'introduction', title: 'Introduction' },
      { key: 'business_overview', title: 'Business Overview' },
      { key: 'functional_overview', title: 'Functional Requirements' },
      { key: 'user_journey', title: 'User Journey' },
      { key: 'architecture_high_level', title: 'High-Level Architecture' },
      { key: 'architecture_detailed', title: 'Detailed Architecture' },
      { key: 'api_specifications', title: 'API Specifications' },
      { key: 'api_flows', title: 'API Flows' },
      { key: 'data_model', title: 'Data Model' },
      { key: 'class_diagrams', title: 'Class Diagrams' },
      { key: 'nfrs', title: 'Non-Functional Requirements' },
      { key: 'error_handling', title: 'Error Handling' },
      { key: 'risks_and_open_items', title: 'Risks & Open Items' },
      { key: 'appendix', title: 'Appendix' },
      { key: 'key_design_decisions', title: 'Key Design Decisions' },
      { key: 'next_steps', title: 'Next Steps' }
    ];

    let hasContent = false;

    sections.forEach(sec => {
      if (data[sec.key]) {
        hasContent = true;
        fullHtml += `<div class="section">${data[sec.key]}</div>`;
      }
    });

    const archText = (data.architecture_high_level || '') + (data.architecture_detailed || '');
    if (archText.length > 0 && !fullHtml.includes('<img')) {
       fullHtml += `
       <div class="section">
         <h3>System Architecture Diagram</h3>
         <div class="diagram-placeholder-wrapper">
            <img src="assets/diagram-placeholder.png" 
                 class="drawio-diagram" 
                 data-xml="${encodeURIComponent(this.emptyGraphXml)}"
                 alt="Click to Add Architecture Diagram"
                 onerror="this.style.display='none'; this.parentElement.innerHTML='<div class=\'drawio-diagram placeholder-box\'>+ Draw Diagram</div>'">
         </div>
       </div>`;
    }

    if (!hasContent) {
        fullHtml += `<p style="color:red; text-align:center;">No content sections found in JSON. Please check console for keys.</p>`;
    }

    // <--- CHANGED: Assign string directly. Do NOT sanitize here. The HTML pipe will do it.
    this.documentContent = fullHtml; 
  }

  // --- EDITING LOGIC ---
  enableEdit() { 
    this.isEditing = true; 
    this.editModeChange.emit(true); // Notify Parent
    if (this.editorRef) {
      this.originalContent = this.editorRef.nativeElement.innerHTML; 
    }
  }

  saveEdit() { 
    this.isEditing = false; 
    this.editModeChange.emit(false); // Notify Parent
    if (this.editorRef) {
      const updatedHtml = this.editorRef.nativeElement.innerHTML;
      this.documentContent = updatedHtml; 
      this.contentSaved.emit(updatedHtml); 
    }
  }

  cancelEdit() { 
    this.isEditing = false; 
    this.editModeChange.emit(false); // Notify Parent
    if (this.editorRef) {
      this.editorRef.nativeElement.innerHTML = this.originalContent; 
    }
  }

  execCommand(cmd: string, val: string = '') { 
    document.execCommand(cmd, false, val); 
  }

  // --- DRAW.IO LOGIC ---
  handleEditorClick(event: MouseEvent) {
    if (!this.isEditing) return;
    
    const target = event.target as HTMLElement;
    if (target.classList.contains('drawio-diagram') || target.closest('.drawio-diagram')) {
      const element = target.tagName === 'IMG' ? target as HTMLImageElement : target.querySelector('img') as HTMLImageElement;
      
      if (element) {
        this.currentImageElement = element;
        const rawXml = this.currentImageElement.getAttribute('data-xml');
        this.pendingXml = rawXml ? decodeURIComponent(rawXml) : this.emptyGraphXml;
        this.isDrawIoOpen = true;
      } else if (target.classList.contains('placeholder-box')) {
         this.pendingXml = this.emptyGraphXml;
         this.isDrawIoOpen = true;
      }
    }
  }

  closeDrawIo() { 
    this.isDrawIoOpen = false; 
    this.currentImageElement = null; 
  }

  @HostListener('window:message', ['$event'])
  onDrawIoMessage(event: MessageEvent) {
    if (!this.isDrawIoOpen || !event.data || typeof event.data !== 'string') return;
    
    let msg; 
    try { msg = JSON.parse(event.data); } catch (e) { return; }
    
    if (msg.event === 'init') {
        this.sendToIframe({ action: 'load', xml: this.pendingXml, autosave: 1 });
    }
    else if (msg.event === 'save') {
        this.sendToIframe({ action: 'export', format: 'xmlpng', spin: 'Saving...' });
    }
    else if (msg.event === 'export') {
      if (this.currentImageElement) {
         this.currentImageElement.src = msg.data;
         if (msg.xml) this.currentImageElement.setAttribute('data-xml', encodeURIComponent(msg.xml));
      } else {
         this.execCommand('insertHTML', `<img src="${msg.data}" class="drawio-diagram" data-xml="${encodeURIComponent(msg.xml)}" style="max-width:100%; margin: 10px auto; display:block; cursor:pointer;">`);
      }
      this.closeDrawIo();
    }
    else if (msg.event === 'exit') {
        this.closeDrawIo();
    }
  }

  sendToIframe(message: any) {
    const iframe = document.getElementById('drawio-iframe') as HTMLIFrameElement;
    if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage(JSON.stringify(message), '*');
    }
  }
}
  */








/*
import { Component, ElementRef, HostListener, Input, OnChanges, SimpleChanges, ViewChild, EventEmitter, Output } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser'; 

@Component({
  selector: 'app-document-editor',
  templateUrl: './document-editor.component.html',
  styleUrls: ['./document-editor.component.scss']
})
export class DocumentEditorComponent implements OnChanges {
  @Input() docData: any; 
  @ViewChild('editor', { static: false }) editorRef!: ElementRef;

  // --- State Variables ---
  isEditing = false;
  documentContent: string = ''; 
  originalContent: string = '';
  
  // --- Draw.io Variables ---
  isDrawIoOpen = false;
  drawIoUrl: SafeResourceUrl;
  currentImageElement: HTMLImageElement | null = null;
  pendingXml: string = '';
  emptyGraphXml = '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel>';

  // --- NEW: Communication with Parent ---
  @Output() contentSaved = new EventEmitter<string>();    // Sends HTML to parent
  @Output() editModeChange = new EventEmitter<boolean>(); // Notifies if currently editing

  constructor(private sanitizer: DomSanitizer) {
    this.drawIoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      'https://embed.diagrams.net/?embed=1&ui=min&spin=1&modified=unsavedChanges&proto=json'
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['docData'] && this.docData) {
      // If content is passed as a string (existing doc), use it
      if (typeof this.docData.introduction === 'string') {
        this.documentContent = this.docData.introduction;
      }
    }
  }

  // --- EDITING LOGIC ---
  enableEdit() { 
    this.isEditing = true; 
    this.editModeChange.emit(true); // Tell parent we are in Edit Mode
    if (this.editorRef) {
      this.originalContent = this.editorRef.nativeElement.innerHTML; 
    }
  }

  saveEdit() { 
    this.isEditing = false; 
    this.editModeChange.emit(false); // Tell parent we finished
    if (this.editorRef) {
      const updatedHtml = this.editorRef.nativeElement.innerHTML;
      this.documentContent = updatedHtml; 
      this.contentSaved.emit(updatedHtml); // Push content to parent state
    }
  }

  cancelEdit() { 
    this.isEditing = false; 
    this.editModeChange.emit(false); 
    if (this.editorRef) {
      this.editorRef.nativeElement.innerHTML = this.originalContent; 
    }
  }

  execCommand(cmd: string, val: string = '') { 
    document.execCommand(cmd, false, val); 
  }

  // handleEditorClick(event: MouseEvent) {
  //   if (!this.isEditing) return;
  //   const target = event.target as HTMLElement;
  
  //   if (target.tagName === 'IMG' && target.classList.contains('drawio-diagram')) {
  //     const element = target as HTMLImageElement;
  //     this.currentImageElement = element;
  //     const rawValue = target.getAttribute('data-xml') || '';
  
  //     try {
  //       // Decode the URL-encoded string from the backend
  //       this.pendingXml = decodeURIComponent(rawValue);
  //     } catch (e) {
  //       // Fallback if the string was somehow already raw XML
  //       this.pendingXml = rawValue;
  //     }
      
  //     if (!this.pendingXml) this.pendingXml = this.emptyGraphXml;
  //     this.isDrawIoOpen = true;
  //   }
  // }

  // @HostListener('window:message', ['$event'])
  // onDrawIoMessage(event: MessageEvent) {
  //   if (!this.isDrawIoOpen || !event.data || typeof event.data !== 'string') return;
    
  //   let msg; 
  //   try { msg = JSON.parse(event.data); } catch (e) { return; }
    
  //   if (msg.event === 'init') {
  //       this.sendToIframe({ action: 'load', xml: this.pendingXml, autosave: 1 });
  //   }
  //   else if (msg.event === 'save') {
  //       // Export as xmlpng (PNG + XML metadata)
  //       this.sendToIframe({ action: 'export', format: 'xmlpng', spin: 'Updating Diagram...' });
  //   }
  //   else if (msg.event === 'export') {
  //     if (this.currentImageElement) {
  //        // Update the image in the contentEditable sheet
  //        this.currentImageElement.src = msg.data; // New Base64 Image
  //        if (msg.xml) {
  //          // Save the XML metadata for future edits
  //          this.currentImageElement.setAttribute('data-xml', encodeURIComponent(msg.xml));
  //        }
  //     }
      
  //     // Auto-save the content to parent so diagrams aren't lost if they don't click Save
  //     if (this.editorRef) {
  //       this.contentSaved.emit(this.editorRef.nativeElement.innerHTML);
  //     }
      
  //     this.isDrawIoOpen = false;
  //   }
  //   else if (msg.event === 'exit') {
  //       this.isDrawIoOpen = false;
  //   }
  // }


  handleEditorClick(event: MouseEvent) {
    if (!this.isEditing) return;
    const target = event.target as HTMLElement;
  
    if (target.tagName === 'IMG' && target.classList.contains('drawio-diagram')) {
      const element = target as HTMLImageElement;
      this.currentImageElement = element;
      
      // 1. Get the encoded XML from the data-xml attribute provided by backend
      const rawValue = element.getAttribute('data-xml') || '';
      
      try {
        // 2. Decode the backend's strict URL encoding
        this.pendingXml = decodeURIComponent(rawValue);
      } catch (e) {
        this.pendingXml = rawValue; // Fallback
      }
      
      // 3. If decoding fails or XML is empty, fallback to the image src itself (xmlpng import)
      if (!this.pendingXml && element.src.startsWith('data:image/png;base64,')) {
          this.pendingXml = element.src; 
      }
  
      if (!this.pendingXml) this.pendingXml = this.emptyGraphXml;
      this.isDrawIoOpen = true;
    }
  }
  
  @HostListener('window:message', ['$event'])
  onDrawIoMessage(event: MessageEvent) {
    if (!this.isDrawIoOpen || !event.data || typeof event.data !== 'string') return;
    
    let msg; 
    try { msg = JSON.parse(event.data); } catch (e) { return; }
    
    if (msg.event === 'init') {
      // Check if we are loading a Base64 image (xmlpng) or raw XML
      if (this.pendingXml && this.pendingXml.startsWith('data:image/png;base64,')) {
          this.sendToIframe({ 
              action: 'import', 
              format: 'xmlpng', 
              data: this.pendingXml 
          });
      } else {
          // Fallback for standard XML strings
          this.sendToIframe({ 
              action: 'load', 
              xml: this.pendingXml, 
              autosave: 1 
          });
      }
  }
    else if (msg.event === 'save') {
      // Request export as xmlpng to keep image and XML synced
      this.sendToIframe({ action: 'export', format: 'xmlpng', spin: 'Updating Diagram...' });
    }
    else if (msg.event === 'export') {
      if (this.currentImageElement) {
         // Update visual src with new Base64 PNG
         this.currentImageElement.src = msg.data; 
         if (msg.xml) {
           // Update data-xml attribute for future edits
           this.currentImageElement.setAttribute('data-xml', encodeURIComponent(msg.xml));
         }
      }
      
      // Notify DesignDocumentComponent (parent) to enable 'Save Changes'
      if (this.editorRef) {
        this.contentSaved.emit(this.editorRef.nativeElement.innerHTML);
      }
      this.isDrawIoOpen = false;
    }
    else if (msg.event === 'exit') {
      this.isDrawIoOpen = false;
    }
  }
  

  sendToIframe(message: any) {
    const iframe = document.getElementById('drawio-iframe') as HTMLIFrameElement;
    if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage(JSON.stringify(message), '*');
    }
  }
}
*/











import { Component, ElementRef, HostListener, Input, OnChanges, SimpleChanges, ViewChild, EventEmitter, Output } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-document-editor',
  templateUrl: './document-editor.component.html',
  styleUrls: ['./document-editor.component.scss']
})
export class DocumentEditorComponent implements OnChanges {
  @Input() docData: any;
  @ViewChild('editor', { static: false }) editorRef!: ElementRef;

  // --- State Variables ---
  isEditing = false;
  documentContent: string = '';
  originalContent: string = '';

  // --- Draw.io Variables ---
  isDrawIoOpen = false;
  drawIoUrl: SafeResourceUrl;
  currentImageElement: HTMLImageElement | null = null;
  pendingXml: string = '';
  pendingMermaid: string = ''; // <--- Tracks Mermaid strings
  emptyGraphXml = '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel>';

  private savedRange: Range | null = null;

  @Output() contentSaved = new EventEmitter<string>();
  @Output() editModeChange = new EventEmitter<boolean>();

  constructor(private sanitizer: DomSanitizer) {
    this.drawIoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
      'https://embed.diagrams.net/?embed=1&ui=min&spin=1&modified=unsavedChanges&proto=json'
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['docData'] && this.docData) {
      if (typeof this.docData.introduction === 'string') {
        this.documentContent = this.docData.introduction;
      }
    }
  }

  enableEdit() {
    this.isEditing = true;
    this.editModeChange.emit(true);
    if (this.editorRef) {
      this.originalContent = this.editorRef.nativeElement.innerHTML;
    }
  }

  saveEdit() {
    this.isEditing = false;
    this.editModeChange.emit(false);
    if (this.editorRef) {
      const updatedHtml = this.editorRef.nativeElement.innerHTML;
      this.documentContent = updatedHtml;
      this.contentSaved.emit(updatedHtml);
    }
  }

  cancelEdit() {
    this.isEditing = false;
    this.editModeChange.emit(false);
    if (this.editorRef) {
      this.editorRef.nativeElement.innerHTML = this.originalContent;
    }
  }

  execCommand(cmd: string, val: string = '') {
    document.execCommand(cmd, false, val);
  }

  handleEditorClick(event: MouseEvent) {
    if (!this.isEditing) return;
    const target = event.target as HTMLElement;

    if (target.tagName === 'IMG' && target.classList.contains('drawio-diagram')) {
      const element = target as HTMLImageElement;
      this.currentImageElement = element;

      // 1. Extract attributes
      const rawXml = element.getAttribute('data-xml') || '';
      const rawMermaid = element.getAttribute('data-mermaid') || '';

      this.pendingXml = '';
      this.pendingMermaid = '';

      // 2. Decode the backend's data
      if (rawXml) {
        try { this.pendingXml = decodeURIComponent(rawXml); }
        catch (e) { this.pendingXml = rawXml; }
      } else if (rawMermaid) {
        try { this.pendingMermaid = decodeURIComponent(rawMermaid); }
        catch (e) { this.pendingMermaid = rawMermaid; }
      }

      // 3. Fallback for existing legacy Base64 PNGs
      if (!this.pendingXml && !this.pendingMermaid && element.src.startsWith('data:image/png;base64,')) {
        this.pendingXml = element.src;
      }

      if (!this.pendingXml && !this.pendingMermaid) {
        this.pendingXml = this.emptyGraphXml;
      }

      this.isDrawIoOpen = true;
    }
  }

  @HostListener('window:message', ['$event'])
  onDrawIoMessage(event: MessageEvent) {
    if (!this.isDrawIoOpen || !event.data || typeof event.data !== 'string') return;

    let msg;
    try { msg = JSON.parse(event.data); } catch (e) { return; }

    if (msg.event === 'init') {
      // A. If it's Mermaid, send the descriptor payload so Draw.io builds the shapes
      if (this.pendingMermaid) {
        this.sendToIframe({
          action: 'load',
          autosave: 1,
          descriptor: {
            format: 'mermaid',
            data: this.pendingMermaid
          }
        });
      }
      // B. If it's a Base64 image (legacy), import it
      else if (this.pendingXml && this.pendingXml.startsWith('data:image/png;base64,')) {
        this.sendToIframe({
          action: 'import',
          format: 'xmlpng',
          data: this.pendingXml
        });
      }
      // C. Otherwise, load standard XML
      else {
        this.sendToIframe({
          action: 'load',
          xml: this.pendingXml,
          autosave: 1
        });
      }
    }
    else if (msg.event === 'save') {
      // Tell Draw.io to only export the shapes, not the whole page
      this.sendToIframe({ 
        action: 'export', 
        format: 'xmlpng', 
        spin: 'Updating Diagram...',
        // Add these properties:
        border: 10,  // Adds a small 10px padding around the shapes
        scale: 1     // Keeps it at 1:1 resolution
      });
    }

    // else if (msg.event === 'export') {
    //   if (this.currentImageElement) {
    //      this.currentImageElement.src = msg.data; 
    //      this.currentImageElement.style.border = 'none';
    //      if (msg.xml) {
    //        this.currentImageElement.setAttribute('data-xml', encodeURIComponent(msg.xml));

    //        // Clean up the Mermaid attribute since it's now standard Draw.io XML
    //        this.currentImageElement.removeAttribute('data-mermaid');
    //      }
    //   }

    //   if (this.editorRef) {
    //     this.contentSaved.emit(this.editorRef.nativeElement.innerHTML);
    //   }

    else if (msg.event === 'export') {
      if (this.currentImageElement) {
        // SCENARIO 1: Updating an existing diagram
        this.currentImageElement.src = msg.data;

        this.currentImageElement.style.width = 'auto'; 
    this.currentImageElement.style.height = 'auto';
    this.currentImageElement.style.maxHeight = '400px';

        if (msg.xml) {
          this.currentImageElement.setAttribute('data-xml', encodeURIComponent(msg.xml));
        }
      } else if (this.savedRange) {
        // SCENARIO 2: Inserting a brand new diagram
        const img = document.createElement('img');
        img.className = 'drawio-diagram';
        img.src = msg.data;
        img.style.display = 'block';
        img.style.margin = '20px auto';
        img.style.maxWidth = '100%';
        img.style.height = 'auto';

        if (msg.xml) {
          img.setAttribute('data-xml', encodeURIComponent(msg.xml));
        }

        // Use the saved range to put the image exactly where the cursor was
        this.savedRange.deleteContents();
        this.savedRange.insertNode(img);

        // Clear the saved range
        this.savedRange = null;
      }

      // Finalize the edit
      if (this.editorRef) {
        this.contentSaved.emit(this.editorRef.nativeElement.innerHTML);
      }
      this.isDrawIoOpen = false;
      this.pendingMermaid = '';
    }
    else if (msg.event === 'exit') {
      this.isDrawIoOpen = false;
      this.pendingMermaid = '';
    }
  }

  // --- TABLE EDITING ACTIONS ---

  private getTableContext() {
    const sel = window.getSelection();
    if (!sel || !sel.anchorNode) return { table: null, cell: null };

    let node = sel.anchorNode as HTMLElement;
    while (node && node.nodeType !== 1) node = node.parentElement as HTMLElement;

    const cell = this.getClosest(node, 'TD') || this.getClosest(node, 'TH');
    const table = this.getClosest(node, 'TABLE');

    return { table: table as HTMLTableElement, cell: cell as HTMLTableCellElement };
  }

  private getClosest(node: HTMLElement, tag: string): HTMLElement | null {
    let curr = node;
    while (curr) {
      if (curr.tagName === tag) return curr;
      curr = curr.parentElement as HTMLElement;
    }
    return null;
  }

  addRow() {
    const { table, cell } = this.getTableContext();
    if (table && cell) {
      const row = cell.parentElement as HTMLTableRowElement;
      const newRow = table.insertRow(row.rowIndex + 1);
      const colCount = table.rows[0].cells.length;

      for (let i = 0; i < colCount; i++) {
        const newCell = newRow.insertCell(i);
        newCell.innerHTML = 'New Data';

        // FIX: Clone the exact CSS string from the cell directly above it
        const referenceCell = row.cells[i];
        newCell.style.cssText = referenceCell?.style.cssText || 'padding: 10px; border: 1px solid #000;';
      }
    } else {
      alert('Click inside a table cell first.');
    }
  }

  addColumn() {
    const { table, cell } = this.getTableContext();
    if (table && cell) {
      const colIndex = cell.cellIndex;

      for (let i = 0; i < table.rows.length; i++) {
        const row = table.rows[i];
        const newCell = row.insertCell(colIndex + 1);

        // FIX: Clone the exact CSS string from the cell directly to the left
        const referenceCell = row.cells[colIndex];
        newCell.style.cssText = referenceCell?.style.cssText || 'padding: 10px; border: 1px solid #000;';

        // Maintain Header vs Data row distinctions based on the reference cell
        if (referenceCell && (referenceCell.tagName === 'TH' || referenceCell.style.backgroundColor)) {
          newCell.innerHTML = 'New Header';
          if (referenceCell.tagName === 'TH') {
            newCell.outerHTML = newCell.outerHTML.replace('<td', '<th').replace('</td', '</th');
          }
        } else {
          newCell.innerHTML = 'New Data';
        }
      }
    } else {
      alert('Click inside a table cell first.');
    }
  }

  insertNewDiagram() {
    if (!this.isEditing) {
      this.enableEdit();
    }

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      alert("Please click inside the document where you want to add the diagram.");
      return;
    }

    this.savedRange = selection.getRangeAt(0)

    // const range = selection.getRangeAt(0);

    // // Create a new image element acting as a placeholder
    // const img = document.createElement('img');
    // img.className = 'drawio-diagram';
    // // Use a temporary transparent pixel or a "Click to Edit" placeholder
    // img.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='; 
    // img.style.width = '100%';
    // img.style.maxWidth = '600px';
    // img.style.border = '2px dashed #1976d2';
    // img.style.cursor = 'pointer';
    // img.setAttribute('data-xml', this.emptyGraphXml);

    // // Insert it at the cursor position
    // range.deleteContents();
    // range.insertNode(img);

    // Immediately trigger the edit logic for this new image
    this.currentImageElement = null;
    this.pendingXml = this.emptyGraphXml;
    this.isDrawIoOpen = true;
  }

  sendToIframe(message: any) {
    const iframe = document.getElementById('drawio-iframe') as HTMLIFrameElement;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(JSON.stringify(message), '*');
    }
  }
}