import { Component, OnInit, ElementRef, ViewChild } from '@angular/core';
import { AppService } from '../../app.service';

export interface Finding {
  vuln_id: string;
  vulnerability: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  port: string;
  service: string;
  evidence: string;
  description: string;
  fix: string;
  isExpanded?: boolean;
  isSelected?: boolean;
  isChatOpen?: boolean;
  isBotLoading?: boolean;
  chatHistory?: { role: 'user' | 'assistant', content: string }[];
}

@Component({
  selector: 'app-penetration-testing',
  templateUrl: './penetration-testing.component.html',
  styleUrls: ['./penetration-testing.component.scss']
})
export class PenetrationTestingComponent implements OnInit {
  @ViewChild('scrollMe') private myScrollContainer!: ElementRef;

  targetType: string = 'Input';
  targetValue: string = '';
  activeTab: string = 'nmap';
  currentTarget: string = '';
  currentReportId: string = '';
  isLoading: boolean = false;
  isHistoryOpen: boolean = false;

  results: Record<string, Finding[]> = { nmap: [], nikto: [], whatweb: [] };
  scanHistory: any[] = [];

  constructor(private appService: AppService) {}

  ngOnInit(): void {
    this.loadHistory();
  }

  // --- API Methods ---
  loadHistory(): void {
    this.appService.getMetatronHistory().subscribe(res => {
      // Sort by timestamp in descending order (Newest first)
      this.scanHistory = res.reports.sort((a: any, b: any) => {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      });
    });
  }

  sendPayload(): void {
    if (!this.targetValue) return;
    this.isLoading = true;
    this.appService.runScan(this.targetValue).subscribe({
      next: (res) => {
        this.currentReportId = res._id;
        this.processScanData(res);
        this.loadHistory();
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  loadScanDetails(reportId: string): void {
    this.isLoading = true;
    this.isHistoryOpen = false;
    this.appService.getMetatronReportById(reportId).subscribe(res => {
      this.currentReportId = res._id;
      this.processScanData(res);
      this.isLoading = false;
    });
  }

  private processScanData(data: any): void {
    const targetResult = data.results[0];
    this.currentTarget = targetResult.target;
    this.results = { nmap: [], nikto: [], whatweb: [] };
  
    targetResult.tools.forEach((tool: any) => {
      const toolName = tool.tool.toLowerCase();
      if (this.results[toolName]) {
        this.results[toolName] = tool.vulnerabilities.map((v: any) => ({
          ...v,
          vuln_id: v.vuln_id, // CRITICAL: Ensure this is mapped
          vulnerability: v.vuln_name,
          severity: v.severity.toUpperCase(),
          isExpanded: false,
          isSelected: false,
          isChatOpen: false,
          chatHistory: [] // Initialize as empty
        }));
      }
    });
  }

  formatChat(text: string): string {
    if (!text) return '';
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>');
  }

  toggleChat(item: Finding, event: MouseEvent): void {
    event.stopPropagation();
    item.isChatOpen = !item.isChatOpen;
  
    // Only fetch history if the chat is being opened and the history is currently empty
    if (item.isChatOpen && (!item.chatHistory || item.chatHistory.length === 0)) {
      item.isBotLoading = true;
      
      this.appService.getChatHistory(this.currentReportId, item.vuln_id).subscribe({
        next: (res) => {
          if (res.history && res.history.length > 0) {
            // Map backend history format to frontend message format
            item.chatHistory = res.history.flatMap((h: any) => [
              { role: 'user', content: h.question },
              { role: 'assistant', content: this.formatChat(h.answer) }
            ]);
          } else {
            // Default starting message if no history exists in DB
            item.chatHistory = [{ 
              role: 'assistant', 
              content: `Hello! I'm Metatron. I can help you understand the **${item.vulnerability}** vulnerability found on port **${item.port}**. What would you like to know?` 
            }];
          }
          item.isBotLoading = false;
        },
        error: (err) => {
          console.error("Chat History Error:", err);
          item.isBotLoading = false;
          // Fallback message
          item.chatHistory = [{ role: 'assistant', content: "Error loading conversation history." }];
        }
      });
    }
  }

  // --- UI Interactions ---
  toggleRow(item: Finding): void {
    const currentState = item.isExpanded;
    // Single expansion logic
    Object.keys(this.results).forEach(k => 
      this.results[k].forEach(f => { f.isExpanded = false; f.isChatOpen = false; })
    );
    item.isExpanded = !currentState;
  }

  sendMessage(item: Finding, input: HTMLInputElement): void {
    const msg = input.value.trim();
    if (!msg || !this.currentReportId) return;
  
    item.chatHistory?.push({ role: 'user', content: msg });
    input.value = '';
    item.isBotLoading = true;
  
    this.appService.metatronChat({
      report_id: this.currentReportId,
      vuln_id: item.vuln_id,
      message: msg
    }).subscribe({
      next: (res) => {
        item.chatHistory?.push({ role: 'assistant', content: this.formatChat(res.answer) });
        item.isBotLoading = false;
      },
      error: () => item.isBotLoading = false
    });
  }

  formatChatContent(text: string): string {
    if (!text) return '';
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Handle Bold **text**
      .replace(/\n/g, '<br>'); // Handle new lines for list-like look
  }

  getSeverityClass(s: string) { return `badge-${s.toLowerCase()}`; }

  private getSelectedVulnerabilities() {
    const selectedList: { tool: string, vuln_name: string }[] = [];
    
    Object.keys(this.results).forEach(toolKey => {
      this.results[toolKey].forEach(finding => {
        if (finding.isSelected) {
          selectedList.push({
            tool: toolKey, // e.g., 'nmap'
            vuln_name: finding.vulnerability
          });
        }
      });
    });
    
    return selectedList;
  }

  export(type: 'pdf' | 'excel'): void {
    const selectedIds: string[] = [];
    
    // Aggregate vuln_id from all tabs
    Object.keys(this.results).forEach(k => {
      this.results[k].forEach(f => {
        if (f.isSelected) selectedIds.push(f.vuln_id);
      });
    });
  
    if (!selectedIds.length) return alert("Select vulnerabilities first.");
  
    const payload = { 
      report_id: this.currentReportId, 
      vuln_ids: selectedIds 
    };
  
    const request = type === 'pdf' ? 
      this.appService.exportSelectedPDF(payload) : 
      this.appService.exportSelectedExcel(payload);
  
    request.subscribe(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Metatron_Report_${this.currentReportId}.${type === 'pdf' ? 'pdf' : 'xlsx'}`;
      a.click();
      window.URL.revokeObjectURL(url);
    });
  }
  
}