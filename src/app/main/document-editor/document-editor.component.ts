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