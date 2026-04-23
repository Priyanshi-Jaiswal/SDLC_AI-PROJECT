import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, NavigationEnd } from '@angular/router';
import { AppService } from '../../app.service';
import { ColDef, RowSelectedEvent, CellClickedEvent, GridApi } from 'ag-grid-community';
import { MatDialog } from '@angular/material/dialog';
import { AddBusinessReqComponent } from './add-business-req/add-business-req.component';
import { forkJoin } from 'rxjs';
import { GridReadyEvent } from 'ag-grid-community';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'app-business-req',
  templateUrl: './business-req.component.html',
  styleUrl: './business-req.component.scss'
})
export class BusinessReqComponent implements OnInit {
  private gridApi!: GridApi;
  selectedRow: any;
  rowSelection: "multiple" | "multiple" = "multiple";
  paginationPageSizeSelector = [5, 10, 20, 50, 100, 200];
  rowData: any[] = [];
  private jiraBaseUrl = 'https://iotpegenai.atlassian.net/browse/';

  colDefs: ColDef[] = [
    { field: "select", headerName: "", checkboxSelection: true, headerCheckboxSelection: true, flex: 0.55 },
    { field: "project_name", headerName: "Project Name", filter: 'agTextColumnFilter', flex: 2 },
    { field: "_id", headerName: "BR ID", filter: 'agTextColumnFilter', flex: 2 },
    // { field: "jira_id", headerName: "Epic ID", filter: 'agTextColumnFilter', flex: 2 },
    {
      field: "jira_id", headerName: "Epic ID", filter: 'agTextColumnFilter', flex: 1.5,
      cellRenderer: (params: any) => {
        if (params.value) {
          const jiraLink = this.jiraBaseUrl + params.value;
          return `<a href="${jiraLink}" target="_blank" style="color: black; text-decoration: none; cursor: pointer;">${params.value}</a>`;
        }
        return params.value || '';
      }
    },
    { field: "title", headerName: "Title", filter: 'agTextColumnFilter', flex: 4, editable: true },
    { field: "business_requirement", headerName: "Requirement", filter: 'agTextColumnFilter', flex: 6, editable: true },
    {
      field: "fr_count", headerName: "FR Count", filter: 'agTextColumnFilter', flex: 2,
      cellStyle: {
        cursor: 'pointer'
      }
    }
  ];

  constructor(private appService: AppService, private router: Router, private route: ActivatedRoute, private dialog: MatDialog) { }

  ngOnInit(): void {
    this.getBusinessRequirements();
  }

  onGridReady(params: GridReadyEvent) {
    this.gridApi = params.api;
  }
  getBusinessRequirements() {
    this.appService.getBusinessRequirements().subscribe({
      next: (data: any) => {
        console.log("Fetched data:", data);
        this.rowData = data;
      },
      error: (err) => {
        console.error("Error fetching business requirements:", err);
        // alert("Failed to load business requirements.");
      }
    });
  }

  onRowSelected(event: RowSelectedEvent) {
    const selectedNodes = event.api.getSelectedNodes();
    this.selectedRow = selectedNodes.map(node => node.data);
  }

  onCellClicked(event: CellClickedEvent) {
    if (event.colDef.field === 'fr_count') {

      console.log("Full Row Data:", event.data);
      
      const brId = event.data._id;
      const projectName = event.data.project_name;

      if (brId) {
        console.log(`FR Count clicked for ${brId}, navigating...`);
        this.router.navigate(['/functionalReq', brId], {
          state: { projectName: projectName }
        });
      }
      else {
        console.error("Navigation failed: brId is missing in row data!");
      }
    }
  }

  onGenerate() {
    if (!this.selectedRow || this.selectedRow.length === 0) {
      alert("Please select a requirement to generate FRs.");
      return;
    }

    if (this.selectedRow.length > 1) {
      alert("Please select only one requirement at a time.");
      return;
    }
    const selectedReq = this.selectedRow[0];
    const brId = selectedReq._id;
    const projectName = selectedReq.project_name;

    if (!brId) {
      alert("Error: Selected row is missing a Request ID (_id).");
      return;
    }

    console.log(`Generating FRs for BR_ID: ${brId}`);

    this.gridApi.showLoadingOverlay();

    this.appService.generateFunctionalRequirements(brId).subscribe({
      next: (generatedFRs) => {
        this.gridApi.hideOverlay();
        const count = Array.isArray(generatedFRs) ? generatedFRs.length : 0;

        console.log("Generated FRS:", generatedFRs);
        // alert(`Successfully generated ${count} functional requirements.`);
        this.router.navigate(['/functionalReq', brId], {
          state: { projectName: projectName }
        });
      },
      error: (err) => {
        this.gridApi.hideOverlay();
        console.error("Error generating functional requirements:", err);
        alert(`Failed to generate requirements: ${err.error?.error || 'Check console for details.'}`);
      }
    });
  }

  onCreate() {
    const dialogRef = this.dialog.open(AddBusinessReqComponent, {
      data: { isEdit: false },
      width: '600px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(res => {
      if (res) {
        console.log("Dialog closed with data:", res);

        const formData = new FormData();
        formData.append('project_name', res.project.title);
        formData.append('request_id', res.reqId);
        formData.append('title', res.title);
        formData.append('business_requirement', res.businessReq);
        formData.append('business_objective', res.businessObj);

        if (res.sourceType === 'file' && res.sourceFile) {
          formData.append('file', res.sourceFile, res.sourceFile.name);
          formData.append('yaml_url', '');
        } else {
          formData.append('yaml_url', res.sourceUrl || '');

        }

        this.appService.createBusinessRequirement(formData).subscribe({
          next: (response) => {
            console.log("API Response:", response);
            // alert('Business Requirement saved successfully!');
            this.getBusinessRequirements();
          },
          error: (err) => {
            console.error('Error creating Business Requirement:', err);
            alert(`Failed to create Business Requirement: ${err.error?.error || 'Check console for details.'}`);
          }
        });
      }
      else {
        console.warn("Dialog closed without data (cancelled).");
      }
    });
  }

  onEdit() {
    if (!this.selectedRow || this.selectedRow.length === 0) {
      alert("Please select a requirement to edit.");
      return;
    }

    if (this.selectedRow.length > 1) {
      alert("Please select only one requirement to edit.");
      return;
    }

    const selectedData = this.selectedRow[0];
    const brIdToEdit = selectedData._id;

    const dialogRef = this.dialog.open(AddBusinessReqComponent, {
      data: {
        isEdit: true,
        requirementData: selectedData
      },
      width: '600px',
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(res => {
      if (res) {
        console.log("Dialog closed with data for update:", res);

        const formData = new FormData();
        formData.append('project_name', res.project.title);
        formData.append('title', res.title);
        formData.append('business_requirement', res.businessReq);
        formData.append('business_objective', res.businessObj);

        if (res.sourceType === 'file' && res.sourceFile) {
          formData.append('file', res.sourceFile, res.sourceFile.name);
          formData.append('yaml_url', '');
        } else {
          formData.append('yaml_url', res.sourceUrl || '');
        }

        this.appService.updateBusinessRequirement(brIdToEdit, formData).subscribe({
          next: (response) => {
            console.log("API Update Response:", response);
            // alert('Business Requirement updated successfully!');
            this.getBusinessRequirements();
            this.selectedRow = [];
          },
          error: (err) => {
            console.error('Error updating Business Requirement:', err);
            alert(`Failed to update Business Requirement: ${err.error?.error || 'Check console for details.'}`);
          }
        });
      }
      else {
        console.warn("Edit dialog closed without data (cancelled).");
      }
    });
  }

  onDelete() {
    if (!this.selectedRow || this.selectedRow.length === 0) {
      alert("Please select one or more requirements to delete.");
      return;
    }

    const idsToDelete: string[] = this.selectedRow.map((row: any) => row._id);
    const count = idsToDelete.length;

    const deleteRequests = idsToDelete.map(id =>
      this.appService.deleteBusinessRequirement(id)
    );

    forkJoin(deleteRequests).subscribe({
      next: (results) => {
        console.log("Delete results:", results);
        // alert(`Successfully deleted ${count} requirement(s).`);
        this.getBusinessRequirements();
        this.selectedRow = [];
      },
      error: (err) => {
        console.error("Error deleting requirements:", err);
        alert(`Failed to delete one or more requirements: ${err.error?.error || 'Check console.'}`);
        this.getBusinessRequirements();
        this.selectedRow = [];
      }
    });
  }

  onDesignDocument() {
    if (!this.selectedRow || this.selectedRow.length !== 1) {
      alert("Please select exactly one Project/BR to generate the Design Document.");
      return;
    }

    const brId = this.selectedRow[0]._id;

    // Fetch the full hierarchy before navigating
    this.appService.getRequirementsHierarchy(brId).subscribe({
      next: (data: any) => {
        // Navigate to the new Design Doc page and pass the data
        this.router.navigate(['/designDocument'], {
          state: { hierarchyData: data }
        });
      },
      error: (err) => {
        console.error("Error fetching hierarchy:", err);
        alert("Failed to load hierarchy data.");
      }
    });
  }


  /**
   * PDF EXPORT - Uses GET /api/testcases/br/<br_id>
   * This method groups the flat response by FR and User Story to look professional.
   */
  async downloadDeepPDF() {
    if (!this.selectedRow || this.selectedRow.length === 0) {
      alert("Please select at least one Business Requirement.");
      return;
    }

    const doc = new jsPDF();
    const margin = 10;
    const pageWidth = 180;
    let y = 20;

    this.gridApi.showLoadingOverlay();

    try {
      for (const br of this.selectedRow) {
        // Your backend uses <br_id> which matches the _id in your grid (e.g., ITDA-BR-002)
        const brId = br._id;
        const res: any = await lastValueFrom(this.appService.getTestCasesBySingleBR(brId));
        const traceData: any[] = res.response || [];

        // 1. BR Header
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        y = this.addWrappedText(doc, `BUSINESS REQUIREMENT: ${br.title || brId}`, margin, y, pageWidth);

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        y = this.addWrappedText(doc, `Description: ${br.business_requirement || 'N/A'}`, margin + 5, y, pageWidth - 10);
        y += 5;

        if (traceData.length === 0) {
          y = this.addWrappedText(doc, "   (No linked FRs, User Stories, or Test Cases found)", margin + 5, y, pageWidth - 10);
        } else {
          // Tracking variables to prevent repeating headers
          let lastFrId = '';
          let lastUsJira = '';

          traceData.forEach((row: any) => {
            // 2. FR Level Header
            if (row.fr_id && row.fr_id !== lastFrId) {
              doc.setFont("helvetica", "bold");
              y = this.addWrappedText(doc, `  FR: ${row.fr_id} - ${row.fr_type || ''}`, margin + 5, y, pageWidth - 15);
              lastFrId = row.fr_id;
              lastUsJira = ''; // Reset US for new FR
            }

            // 3. User Story Level Header
            const usId = row.userstory || 'N/A';
            if (usId !== lastUsJira) {
              doc.setFont("helvetica", "bold");
              doc.setTextColor(80, 80, 80); // Dark Gray
              y = this.addWrappedText(doc, `    User Story: ${usId} - ${row.userstory_title || ''}`, margin + 10, y, pageWidth - 20);
              lastUsJira = usId;
            }

            // 4. Test Case Content
            doc.setFont("helvetica", "normal");
            doc.setTextColor(0, 0, 0); // Black
            if (row.testcases) {
              const tcLine = `      TC: ${row.testcases} ${row.tc_jira_key ? '[' + row.tc_jira_key + ']' : ''}`;
              y = this.addWrappedText(doc, tcLine, margin + 15, y, pageWidth - 30);
            } else {
              y = this.addWrappedText(doc, `      (No test cases generated)`, margin + 15, y, pageWidth - 30);
            }
            y += 2;
          });
        }

        y += 5;
        doc.line(margin, y, 195, y); // Separator line between selected BRs
        y += 10;
      }
      doc.save(`Traceability_Report_${Date.now()}.pdf`);
    } catch (error) {
      console.error("PDF Export Error:", error);
      alert("Failed to fetch traceability data from the server.");
    } finally {
      this.gridApi.hideOverlay();
    }
  }

  
  /*
  async exportDeepExcel() {
    if (!this.selectedRow || this.selectedRow.length === 0) {
      alert("Please select requirements to export.");
      return;
    }

    this.gridApi.showLoadingOverlay();

    try {
      const payload = {
        br_list: this.selectedRow.map((row: any) => ({ _id: row._id }))
      };

      const res: any = await lastValueFrom(this.appService.getMultipleTestCasesByBR(payload));
      const traceData: any[] = res.response || [];

      if (traceData.length === 0) {
        alert("No data found in the database for the selected requirements.");
        return;
      }

      // Map exactly to the keys returned in your Python response objects
      const excelRows = traceData.map((item: any) => ({
        'Project': item.project,
        'Business Req ID': item.br_id,
        'Business Req Title': item.br_title,
        'Functional Req ID': item.fr_id,
        'FR Type': item.fr_type,
        'FR Description': item.fr_description,
        'User Story JIRA': item.userstory,
        'User Story Title': item.userstory_title,
        'Test Case': item.testcases,
        'TC JIRA Key': item.tc_jira_key,
        'Test Script': item.testscripts,
        'TS JIRA Key': item.ts_jira_key
      }));

      const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(excelRows);
      const wb: XLSX.WorkBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Traceability Matrix');
      XLSX.writeFile(wb, 'Business_Requirement_Matrix.xlsx');
    } catch (error) {
      console.error("Excel Export Error:", error);
      alert("Excel export failed. Check console for details.");
    } finally {
      this.gridApi.hideOverlay();
    }
  }
    */


  async exportDeepExcel() {
    if (!this.selectedRow || this.selectedRow.length === 0) {
      alert("Please select requirements to export.");
      return;
    }
  
    this.gridApi.showLoadingOverlay();
  
    try {
      const payload = {
        br_list: this.selectedRow.map((row: any) => ({ _id: row._id }))
      };
  
      const res: any = await lastValueFrom(this.appService.getMultipleTestCasesByBR(payload));
      const traceData: any[] = res.response || [];
  
      if (traceData.length === 0) {
        alert("No data found to export.");
        return;
      }
  
      // 1. READ-ONLY COPY: We use this strictly to check if rows match
      const rawRows: any[] = traceData.map((item: any) => ({
        'Project': item.project || '',
        'Business Req ID': item.br_id || '',
        'Business JIRA': item.br_jira_id || '',
        'BR Title': item.br_title || '',
        'Business Requirement': item.br_req || '',
        'Functional Req ID': item.fr_id || '',
        'Functional JIRA': item.epic_id || '',
        'FR Type': item.fr_type || '',
        'FR Description': item.fr_description || '',
        'User Story JIRA': item.userstory || '',
        'User Story Title': item.userstory_title || '',
        'Test Case': item.testcases || '',
        'TC JIRA Key': item.tc_jira_key || '',
        'Test Script': item.testscripts || '',
        'TS JIRA Key': item.ts_jira_key || ''
      }));
  
      // 2. WRITE COPY: This is the actual data we will send to Excel and modify
      const excelRows: any[] = JSON.parse(JSON.stringify(rawRows));
  
      const merges: XLSX.Range[] = [];
      
      // We want to merge the first 7 columns (Project down to User Story Title)
      const mergeCols = [
        'Project', 'Business Req ID', 'Business JIRA', 'Business Req Title', 'Business Requirement',
        'Functional Req ID', 'Functional JIRA', 'FR Type', 'FR Description',
         'User Story JIRA', 'User Story Title'
      ]; 
  
      // 3. MERGE CALCULATION LOGIC
      mergeCols.forEach((colKey, colIdx) => {
        let startRow = 0; // Data array index
  
        while (startRow < rawRows.length) {
          let endRow = startRow;
  
          // Look ahead to see how many rows match exactly
          while (endRow + 1 < rawRows.length) {
            let isMatch = true;
  
            // CONTEXT CHECK: Ensure the current column AND all parent columns to the left match
            for (let p = 0; p <= colIdx; p++) {
              const parentKey = mergeCols[p];
              // CRITICAL: We use 'rawRows' here so we don't accidentally check deleted text
              if (rawRows[endRow + 1][parentKey] !== rawRows[startRow][parentKey]) {
                isMatch = false;
                break;
              }
            }
  
            if (isMatch) {
              endRow++;
            } else {
              break; // Stop looking if the context breaks
            }
          }
  
          // If we found a block of identical rows, merge them
          if (endRow > startRow) {
            merges.push({
              s: { r: startRow + 1, c: colIdx }, // +1 because row 0 in Excel is the Header
              e: { r: endRow + 1, c: colIdx }
            });
  
            // Empty out the text in the lower rows so the value ONLY exists at the top
            for (let r = startRow + 1; r <= endRow; r++) {
              excelRows[r][colKey] = ""; 
            }
          }
  
          // Move to the next unchecked row
          startRow = endRow + 1;
        }
      });
  
      // 4. GENERATE EXCEL SHEET
      const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(excelRows);
      ws['!merges'] = merges;
  
      // 5. FORMATTING (Column Widths)
      ws['!cols'] = [
        { wch: 15 }, { wch: 20 }, { wch: 15 }, { wch: 30 }, { wch: 50 }, 
        { wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 50 }, { wch: 20 },
        { wch: 30 }, { wch: 50 }, { wch: 15 }, { wch: 50 }, { wch: 15 }
      ];
  
      const wb: XLSX.WorkBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Traceability Matrix');
      XLSX.writeFile(wb, `Traceability_Matrix_${Date.now()}.xlsx`);
  
    } catch (error) {
      console.error("Excel Error:", error);
      alert("Export failed. Check console.");
    } finally {
      this.gridApi.hideOverlay();
    }
  }
    


  /*
  async exportDeepExcel() {
    if (!this.selectedRow || this.selectedRow.length === 0) {
      alert("Please select requirements to export.");
      return;
    }
  
    this.gridApi.showLoadingOverlay();
  
    try {
      const payload = {
        br_list: this.selectedRow.map((row: any) => ({ _id: row._id }))
      };
  
      const res: any = await lastValueFrom(this.appService.getMultipleTestCasesByBR(payload));
      const traceData: any[] = res.response || [];
  
      if (traceData.length === 0) {
        alert("No data found to export.");
        return;
      }
  
      // 1. READ-ONLY COPY: Used to safely check for matching groups
      const rawRows: any[] = traceData.map((item: any) => ({
        'Project': item.project || '',
        'Business Req ID': item.br_id || '',
        'Business Req Title': item.br_title || '',
        'Functional Req ID': item.fr_id || '',
        'FR Type': item.fr_type || '',
        'User Story JIRA': item.userstory || '',
        'User Story Title': item.userstory_title || '',
        'Test Case': item.testcases || '',
        'TC JIRA Key': item.tc_jira_key || '',
        'Test Script': item.testscripts || '',
        'TS JIRA Key': item.ts_jira_key || ''
      }));
  
      // 2. WRITE COPY: This is what goes into Excel
      const excelRows: any[] = JSON.parse(JSON.stringify(rawRows));
      
      // Columns we want to group (leaving only the top value)
      const mergeCols = [
        'Project', 'Business Req ID', 'Business Req Title', 
        'Functional Req ID', 'FR Type', 'User Story JIRA', 'User Story Title'
      ]; 
  
      // 3. BLANKING LOGIC (No physical merges)
      mergeCols.forEach((colKey, colIdx) => {
        let startRow = 0; 
  
        while (startRow < rawRows.length) {
          let endRow = startRow;
  
          // Look ahead to find all rows in this group
          while (endRow + 1 < rawRows.length) {
            let isMatch = true;
  
            // Context check: Ensure parent columns also match
            for (let p = 0; p <= colIdx; p++) {
              const parentKey = mergeCols[p];
              if (rawRows[endRow + 1][parentKey] !== rawRows[startRow][parentKey]) {
                isMatch = false;
                break;
              }
            }
  
            if (isMatch) {
              endRow++;
            } else {
              break; 
            }
          }
  
          // If we found duplicates, erase the text in the rows beneath the start row
          if (endRow > startRow) {
            for (let r = startRow + 1; r <= endRow; r++) {
              excelRows[r][colKey] = ""; 
            }
          }
  
          // Move to the next group
          startRow = endRow + 1;
        }
      });
  
      // 4. GENERATE EXCEL SHEET (Notice we removed ws['!merges'])
      const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(excelRows);
  
      // 5. FORMATTING (Column Widths)
      ws['!cols'] = [
        { wch: 15 }, { wch: 20 }, { wch: 30 }, { wch: 20 }, 
        { wch: 15 }, { wch: 20 }, { wch: 30 }, { wch: 50 }, 
        { wch: 15 }, { wch: 50 }, { wch: 15 }
      ];
  
      const wb: XLSX.WorkBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Traceability Matrix');
      XLSX.writeFile(wb, `Traceability_Matrix_${Date.now()}.xlsx`);
  
    } catch (error) {
      console.error("Excel Error:", error);
      alert("Export failed. Check console.");
    } finally {
      this.gridApi.hideOverlay();
    }
  }
  */

  mapDeepExcelRow(br: any, fr: any, us: any, tc: any) {
    return {
      'Project': br.project_name || 'N/A',
      'Business Req': br.title || br._id,
      'Functional Req': fr['Req ID'] || fr.fr_id || 'N/A',
      'User Story': us.title || us.userstory || 'N/A',
      'Test Case': tc.testcase || tc.description || (typeof tc === 'string' ? tc : 'N/A')
    };
  }

  addWrappedText(doc: any, text: string, x: number, y: number, width: number): number {
    // splitTextToSize breaks long strings into an array of lines based on the width
    const textLines = doc.splitTextToSize(text || '', width);
    const lineHeight = 7;

    textLines.forEach((line: string) => {
      // Check if we need a new page (standard A4 height is ~297mm)
      if (y > 280) {
        doc.addPage();
        y = 20; // Reset Y to top of the new page
      }
      doc.text(line, x, y);
      y += lineHeight; // Move down for the next line
    });

    return y; // Return the final Y position so the next block of text knows where to start
  }

}
