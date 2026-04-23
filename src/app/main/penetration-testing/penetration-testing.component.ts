// import { Component } from '@angular/core';
// import { AppService } from '../../app.service';

// export interface Finding {
//   vulnerability: string;
//   severity: 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
//   port: string;
//   service: string;
//   evidence: string;
//   description: string;
//   fix: string;
//   isExpanded?: boolean; 
// }

// @Component({
//   selector: 'app-penetration-testing',
//   templateUrl: './penetration-testing.component.html',
//   styleUrls: ['./penetration-testing.component.scss']
// })
// export class PenetrationTestingComponent {
//   targetType: string = 'Input';
//   targetValue: string = '';
//   activeTab: string = 'nmap'; 
//   currentTarget: string = '';
//   isLoading: boolean = false;

//   results: Record<string, Finding[]> = {
//     'nmap': [],
//     'nikto': [],
//     'whatweb': []
//   };

//   constructor(private appService: AppService) {}

//   sendPayload(): void {
//     if (!this.targetValue) return;
    
//     this.isLoading = true;
//     this.appService.runScan(this.targetValue).subscribe({
//       next: (response) => {
//         console.log('Success:', response);
//         // Accessing the first target result from the backend ordered list [cite: 47]
//         const data = response.results[0]; 
//         this.currentTarget = data.target; 
        
//         // Reset and Map results based on the 'tool' key in JSON 
//         this.results = { nmap: [], nikto: [], whatweb: [] };
        
//         data.tools.forEach((toolData: any) => {
//           const toolName = toolData.tool.toLowerCase();
//           if (this.results[toolName]) {
//             this.results[toolName] = toolData.vulnerabilities.map((v: any) => ({
//               vulnerability: v.vuln_name, 
//               severity: v.severity.toUpperCase(), 
//               port: v.port, 
//               service: v.service, 
//               evidence: v.evidence, 
//               description: v.description, 
//               fix: v.fix, 
//               isExpanded: false
//             }));
//           }
//         });
//         this.isLoading = false;
//       },
//       error: (err) => {
//         console.error('Metatron Scan Error:', err);
//         this.isLoading = false;
//       }
//     });
//   }

//   toggleRow(item: Finding): void {
//     item.isExpanded = !item.isExpanded;
//   }

//   getSeverityClass(severity: string): string {
//     return `badge-${severity.toLowerCase()}`;
//   }
// }









/*
import { Component } from '@angular/core';
import { AppService } from '../../app.service';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface Finding {
  vulnerability: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  port: string;
  service: string;
  evidence: string;
  description: string;
  fix: string;
  isExpanded?: boolean;
  isSelected?: boolean; // New property for checkbox selection
  
  isChatOpen?: boolean;      // State for the chatbot
  chatHistory?: ChatMessage[];
}

@Component({
  selector: 'app-penetration-testing',
  templateUrl: './penetration-testing.component.html',
  styleUrls: ['./penetration-testing.component.scss']
})
export class PenetrationTestingComponent {
  targetType: string = 'Input';
  targetValue: string = '';
  activeTab: string = 'nmap'; 
  currentTarget: string = '';
  isLoading: boolean = false;

  results: Record<string, Finding[]> = {
    'nmap': [],
    'nikto': [],
    'whatweb': []
  };

  constructor(private appService: AppService) {}

  sendPayload(): void {
    if (!this.targetValue) return;
    this.isLoading = true;
    this.appService.runScan(this.targetValue).subscribe({
      next: (response) => {
        const data = response.results[0]; 
        this.currentTarget = data.target; 
        this.results = { nmap: [], nikto: [], whatweb: [] };
        
        data.tools.forEach((toolData: any) => {
          const toolName = toolData.tool.toLowerCase();
          if (this.results[toolName]) {
            this.results[toolName] = toolData.vulnerabilities.map((v: any) => ({
              vulnerability: v.vuln_name, 
              severity: v.severity.toUpperCase(), 
              port: v.port, 
              service: v.service, 
              evidence: v.evidence, 
              description: v.description, 
              fix: v.fix, 
              isExpanded: false,
              isSelected: false // Initialize selection as false
            }));
          }
        });
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
      }
    });
  }

  toggleRow(item: Finding): void {
    // Check if the item is already expanded
    const currentlyExpanded = item.isExpanded;
  
    // Collapse all rows in all tabs to ensure only one is open across the app
    Object.keys(this.results).forEach(tab => {
      this.results[tab].forEach(finding => {
        finding.isExpanded = false;
        finding.isChatOpen = false; // Also close chat when collapsing
      });
    });
  
    // Toggle the clicked item based on its previous state
    item.isExpanded = !currentlyExpanded;
  }

  getSeverityClass(severity: string): string {
    return `badge-${severity.toLowerCase()}`;
  }

  // Handle Select All logic
  toggleAll(event: any): void {
    const isChecked = event.target.checked;
    this.results[this.activeTab].forEach(row => row.isSelected = isChecked);
  }

  private getSelectedDataForExport() {
    const exportData: Record<string, Finding[]> = {};
    let totalSelected = 0;

    Object.keys(this.results).forEach(tool => {
      const selectedInTool = this.results[tool].filter(r => r.isSelected);
      if (selectedInTool.length > 0) {
        exportData[tool] = selectedInTool;
        totalSelected += selectedInTool.length;
      }
    });

    return { exportData, totalSelected };
  }

  exportPDF(): void {
    const { exportData, totalSelected } = this.getSelectedDataForExport();
    
    if (totalSelected === 0) {
      alert('Please select at least one row from any tab to export.');
      return;
    }

    console.log(`Exporting PDF for ${this.currentTarget}:`, exportData);
    // Here you would pass exportData to your PDF generation utility
  }

  exportExcel(): void {
    const { exportData, totalSelected } = this.getSelectedDataForExport();

    if (totalSelected === 0) {
      alert('Please select at least one row from any tab to export.');
      return;
    }

    console.log(`Exporting Excel for ${this.currentTarget}:`, exportData);
    // Here you would pass exportData to your Excel generation utility
  }


  toggleChat(item: Finding, event: MouseEvent): void {
    event.stopPropagation();
    item.isChatOpen = !item.isChatOpen;
    if (item.isChatOpen && !item.chatHistory) {
      item.chatHistory = [{ 
        role: 'assistant', 
        content: `I am ready to discuss the ${item.vulnerability} vulnerability. How can I help?` 
      }];
    }
  }

  sendMessage(item: Finding, input: HTMLInputElement): void {
    const message = input.value.trim();
    if (!message) return;

    item.chatHistory?.push({ role: 'user', content: message });
    input.value = '';

    // Here you would call this.appService.askMe() with the row context
    const payload = {
      query: message,
      context: {
        vulnerability: item.vulnerability,
        description: item.description,
        evidence: item.evidence
      }
    };

    this.appService.askMe(payload).subscribe((res: any) => {
      item.chatHistory?.push({ role: 'assistant', content: res.response });
    });
  }
}
  */









import { Component, OnInit } from '@angular/core';
import { AppService } from '../../app.service';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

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
  chatHistory?: ChatMessage[];
}

@Component({
  selector: 'app-penetration-testing',
  templateUrl: './penetration-testing.component.html',
  styleUrls: ['./penetration-testing.component.scss']
})
export class PenetrationTestingComponent implements OnInit {
  targetType: string = 'Input';
  targetValue: string = '';
  activeTab: string = 'nmap';
  currentTarget: string = '';
  currentReportId: string = '';
  isLoading: boolean = false;
  isHistoryOpen: boolean = false;

  results: Record<string, Finding[]> = {
    'nmap': [],
    'nikto': [],
    'whatweb': []
  };

  scanHistory: any[] = [];

  constructor(private appService: AppService) {}

  ngOnInit(): void {
    this.loadHistory();
  }

  // --- CORE API ACTIONS ---

  sendPayload(): void {
    if (!this.targetValue) return;
    this.isLoading = true;
    this.appService.runScan(this.targetValue).subscribe({
      next: (response) => {
        this.currentReportId = response._id;
        this.processScanData(response);
        this.loadHistory(); // Refresh history list
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  loadHistory(): void {
    this.appService.getMetatronHistory().subscribe({
      next: (res) => this.scanHistory = res.reports,
      error: (err) => console.error('History Error:', err)
    });
  }

  loadScanDetails(reportId: string): void {
    this.isLoading = true;
    this.isHistoryOpen = false;
    this.appService.getMetatronReportById(reportId).subscribe({
      next: (report) => {
        this.currentReportId = report._id;
        this.processScanData(report);
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  private processScanData(data: any): void {
    const targetResult = data.results[0];
    this.currentTarget = targetResult.target;
    this.results = { nmap: [], nikto: [], whatweb: [] };

    targetResult.tools.forEach((toolData: any) => {
      const toolName = toolData.tool.toLowerCase();
      if (this.results[toolName]) {
        this.results[toolName] = toolData.vulnerabilities.map((v: any) => ({
          vulnerability: v.vuln_name,
          severity: v.severity.toUpperCase(),
          port: v.port,
          service: v.service,
          evidence: v.evidence,
          description: v.description,
          fix: v.fix,
          isExpanded: false,
          isSelected: false,
          isChatOpen: false,
          chatHistory: []
        }));
      }
    });
  }

  // --- UI LOGIC ---

  toggleRow(item: Finding): void {
    const isCurrentlyExpanded = item.isExpanded;
    // Single-row expansion logic
    Object.keys(this.results).forEach(key => {
      this.results[key].forEach(f => { f.isExpanded = false; f.isChatOpen = false; });
    });
    item.isExpanded = !isCurrentlyExpanded;
  }

  toggleAll(event: any): void {
    const isChecked = event.target.checked;
    this.results[this.activeTab].forEach(row => row.isSelected = isChecked);
  }

  getSeverityClass(severity: string): string {
    return `badge-${severity.toLowerCase()}`;
  }

  // --- CHAT LOGIC ---

  toggleChat(item: Finding, event: MouseEvent): void {
    event.stopPropagation();
    item.isChatOpen = !item.isChatOpen;
    if (item.isChatOpen && item.chatHistory?.length === 0) {
      item.chatHistory.push({ role: 'assistant', content: `Analyzing ${item.vulnerability}. How can I assist?` });
    }
  }

  sendMessage(item: Finding, input: HTMLInputElement): void {
    const msg = input.value.trim();
    if (!msg || !this.currentReportId) return;
  
    item.chatHistory?.push({ role: 'user', content: msg });
    input.value = '';
  
    const payload = {
      report_id: this.currentReportId,
      tool: this.activeTab,
      vuln_name: item.vulnerability,
      message: msg
    };
  
    this.appService.metatronChat(payload).subscribe({
      next: (res) => {
        item.chatHistory?.push({ role: 'assistant', content: res.answer });
      },
      error: (err) => {
        item.chatHistory?.push({ role: 'assistant', content: 'Error communicating with Metatron.' });
      }
    });
  }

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

  
  exportToPDF(): void {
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
  
  exportToExcel(): void {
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