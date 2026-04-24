import { Component, OnInit, ElementRef, ViewChild } from '@angular/core';
import { AppService } from '../../app.service';

export interface Finding {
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
      this.scanHistory = res.reports || [];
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

    targetResult.tools.forEach((t: any) => {
      const toolName = t.tool.toLowerCase();
      if (this.results[toolName]) {
        this.results[toolName] = t.vulnerabilities.map((v: any) => ({
          ...v,
          vulnerability: v.vuln_name,
          severity: v.severity.toUpperCase(),
          isExpanded: false,
          isSelected: false,
          isChatOpen: false,
          chatHistory: []
        }));
      }
    });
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
    
    item.isBotLoading = true; // Start Loading
  
    const payload = {
      report_id: this.currentReportId,
      tool: this.activeTab,
      vuln_name: item.vulnerability,
      message: msg
    };
  
    this.appService.metatronChat(payload).subscribe({
      next: (res) => {
        // Format the response before pushing
        const formattedAnswer = this.formatChatContent(res.answer);
        item.chatHistory?.push({ role: 'assistant', content: formattedAnswer });
        item.isBotLoading = false; // Stop Loading
      },
      error: () => {
        item.isBotLoading = false;
      }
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
  
  exportPDF(): void {
    const selected = this.getSelectedVulnerabilities();
    if (selected.length === 0) {
      alert('Please select at least one vulnerability to export.');
      return;
    }
  
    const payload = {
      report_id: this.currentReportId,
      vulnerabilities: selected
    };
  
    this.appService.exportSelectedPDF(payload).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Metatron_Selected_Report_${this.currentReportId}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => console.error('PDF Export Error:', err)
    });
  }
  
  exportExcel(): void {
    const selected = this.getSelectedVulnerabilities();
    if (selected.length === 0) {
      alert('Please select at least one vulnerability to export.');
      return;
    }
  
    const payload = {
      report_id: this.currentReportId,
      vulnerabilities: selected
    };
  
    this.appService.exportSelectedExcel(payload).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Metatron_Selected_Report_${this.currentReportId}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => console.error('Excel Export Error:', err)
    });
  }
}