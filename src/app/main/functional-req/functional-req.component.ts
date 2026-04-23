import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AgGridAngular } from 'ag-grid-angular';
import {
    ColDef,
    RowSelectedEvent,
    RowClickedEvent,
    FilterChangedEvent,
    GridApi,
    GridReadyEvent,
    IsFullWidthRowParams,
    RowHeightParams,
    ClientSideRowModelModule,
    ModuleRegistry,
    CellClickedEvent
} from 'ag-grid-community';
import jsPDF from 'jspdf';
import * as XLSX from 'xlsx';
import { AppService } from '../../app.service';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { AddFunctionalReqComponent } from './add-functional-req/add-functional-req.component';
import { ReqDetailRendererComponent } from './req-detail-renderer/req-detail-renderer.component';
import { forkJoin, Observable, switchMap, of, map, lastValueFrom } from 'rxjs';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

@Component({
    selector: 'app-functional-req',
    standalone: true,
    imports: [
        CommonModule,
        MatIconModule,
        MatButtonModule,
        MatTooltipModule,
        AgGridAngular,
        // ReqDetailRendererComponent
    ],
    templateUrl: './functional-req.component.html',
    styleUrl: './functional-req.component.scss'
})

export class FunctionalReqComponent {
    private gridApi!: GridApi;
    selectedRow: any;
    brId: string | null = null;
    projectName: string | null = null;
    pageTitle: string = "Functional Requirements";
    rowSelection: "multiple" | "single" = "multiple";
    paginationPageSizeSelector = [5, 10, 20, 50, 100, 200]
    rowData: any[] = [];
    excelData: any;
    private jiraBaseUrl = 'https://iotpegenai.atlassian.net/browse/';

    public fullWidthCellRenderer = ReqDetailRendererComponent;

    public isFullWidthRow = (params: IsFullWidthRowParams) => {
        return params.rowNode.data && params.rowNode.data.isDetailRow === true;
    };

    public getRowHeight = (params: RowHeightParams) => {
        return params.node.data && params.node.data.isDetailRow ? 225 : 50;
    };


    colDefs: ColDef[] = [
        {
            field: "select", headerName: "", checkboxSelection: true, headerCheckboxSelection: true, flex: 0.55,
            cellRenderer: (params: any) => params.data.isDetailRow ? '' : null
        },
        { field: "Req ID", headerName: "FR ID", filter: 'agTextColumnFilter', flex: 2 },
        { field: "project_name", headerName: "Project Name", filter: 'agTextColumnFilter', flex: 2 },
        { field: "br_id", headerName: "BR ID", filter: 'agTextColumnFilter', flex: 2 },
        // { field: "jira_id", headerName: "Epic ID", filter: 'agTextColumnFilter', flex: 1.5},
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
        { field: "Type", headerName: "Type", filter: 'agTextColumnFilter', flex: 2, editable: true },
        { field: "Requirement Description", headerName: "Description", filter: 'agTextColumnFilter', flex: 5, editable: true },
        {
            field: "user_story_count", headerName: "Userstory Count", filter: 'agTextColumnFilter', flex: 2,
            cellStyle: { cursor: 'pointer' }
        }
    ];

    constructor(private appService: AppService, private router: Router, private route: ActivatedRoute, private dialog: MatDialog) {
        const navigation = this.router.getCurrentNavigation();
        this.projectName = navigation?.extras?.state?.['projectName'] || null;
    }

    ngOnInit(): void {
        if (this.route.snapshot.paramMap.has('brId')) {
            this.brId = this.route.snapshot.paramMap.get('brId');
            this.pageTitle = "Functional Requirements";
            this.loadSpecificFRs(this.brId!);
        } else {
            this.pageTitle = "Functional Requirements";
            this.loadAllFRs();
        }
    }

    onGridReady(params: GridReadyEvent) {
        this.gridApi = params.api;
    }


    onRowClicked(event: RowClickedEvent) {
        if (event.data.isDetailRow) return;

        const clickedData = event.data;
        let detailRowWasRemoved = false;
        let removedDetailParentId = null;

        const rowsToRemove: any[] = [];
        this.gridApi.forEachNode((node) => {
            if (node.data && node.data.isDetailRow) {
                rowsToRemove.push(node.data);
                if (node.data.parentData) {
                    removedDetailParentId = node.data.parentData['Req ID'];
                }
            }
        });

        if (rowsToRemove.length > 0) {
            this.gridApi.applyTransaction({ remove: rowsToRemove });
            detailRowWasRemoved = true;
        }

        if (detailRowWasRemoved && removedDetailParentId === clickedData['Req ID']) {
            return;
        }

        const allNodes: any[] = [];
        this.gridApi.forEachNode((node) => allNodes.push(node));

        const newClickedNodeIndex = allNodes.findIndex(node => node.data === clickedData);

        if (newClickedNodeIndex === -1) return;

        const detailRow = {
            isDetailRow: true,
            parentData: clickedData,
            tempId: `detail_${Date.now()}_${Math.random()}`
        };

        this.gridApi.applyTransaction({
            add: [detailRow],
            addIndex: newClickedNodeIndex + 1
        });
    }

    onCellClicked(event: CellClickedEvent) {
        if (event.colDef.field === 'user_story_count') {

            // Use 'Req ID' to filter the User Stories
            const reqId = event.data['Req ID'];

            if (reqId) {
                console.log(`Userstory Count clicked for FR ${reqId}, navigating...`);

                // Navigate to User Story page with query param
                this.router.navigate(['/userStory'], {
                    queryParams: { frId: reqId }
                });
            }
        }
    }

    onFilterChanged(event: FilterChangedEvent) {
        const rowsToRemove: any[] = [];
        this.gridApi.forEachNode((node) => {
            if (node.data && node.data.isDetailRow) {
                rowsToRemove.push(node.data);
            }
        });

        if (rowsToRemove.length > 0) {
            this.gridApi.applyTransaction({ remove: rowsToRemove });
        }
    }

    onRowSelected(event: RowSelectedEvent) {
        const selectedNodes = event.api.getSelectedNodes();
        this.selectedRow = selectedNodes
            .map(node => node.data)
            .filter(data => !data.isDetailRow);
    }

    loadSpecificFRs(brId: string) {
        this.appService.getFunctionalRequirements(brId).subscribe({
            next: (data: any) => {
                console.log("Raw API Response for Specific FRs:", data);

                // The backend now returns the 'frontend_payload' which is a direct array
                if (data && Array.isArray(data)) {
                    this.rowData = data.map((req: any) => ({
                        ...req,
                        // Ensure these fields exist for AG Grid columns
                        br_id: brId,
                        // Use project name from row if navigation state was lost
                        project_name: this.projectName || req.project_name || 'N/A'
                    }));
                }
                // Fallback for older object structure { requirements: [...] }
                else if (data && data.requirements) {
                    this.rowData = data.requirements.map((req: any) => ({
                        ...req,
                        br_id: brId,
                        project_name: this.projectName || data.project_name
                    }));
                } else {
                    console.warn("Received empty or unexpected data format:", data);
                    this.rowData = [];
                }

                console.log("Processed RowData for Grid:", this.rowData);
            },
            error: (err) => {
                console.error("Error fetching functional requirements:", err);
                this.rowData = [];
            }
        });
    }

    loadAllFRs() {
        this.appService.getAllFunctionalRequirements().subscribe({
            next: (data: any[]) => {
                const allRequirements: any[] = [];
                data.forEach(frDoc => {
                    if (frDoc && frDoc.requirements) {
                        const taggedReqs = frDoc.requirements.map((req: any) => ({
                            ...req,
                            _id: req._id,
                            br_id: frDoc.br_id,
                            project_name: frDoc.project_name,
                            // 'Acceptance Criteria': req['Acceptance Criteria'] || 'Criteria not defined'
                        }));
                        allRequirements.push(...taggedReqs);
                    }
                });

                this.rowData = allRequirements;
                console.log("Fetched all FRs:", this.rowData);
            },
            error: (err) => {
                console.error("Error fetching all functional requirements:", err);
                // alert("Could not load all functional requirements.");
            }
        });
    }


    onGenerate() {
        if (!this.selectedRow || this.selectedRow.length === 0) {
            alert("Please select an FR row to generate User Stories.");
            return;
        }
        if (this.selectedRow.length > 1) {
            alert("Please select only one FR at a time.");
            return;
        }

        const selectedFR = this.selectedRow[0];
        const brId = selectedFR.br_id;
        const reqId = selectedFR['Req ID'];

        // Show loading indicator
        this.gridApi.showLoadingOverlay();

        // Call the backend API which now handles JIRA creation AND Database saving
        this.appService.generateUserStories(brId, reqId).subscribe({
            next: (res: any) => {
                this.gridApi.hideOverlay();

                const count = Array.isArray(res) ? res.length : 0;
                // alert(`Successfully generated ${count} User Stories!`);

                // Navigate to User Story page with the FR ID as a query parameter
                this.router.navigate(['/userStory'], {
                    queryParams: { frId: reqId }
                });
            },
            error: (err) => {
                this.gridApi.hideOverlay();
                console.error("Error generating user stories:", err);
                alert("Failed to generate User Stories. Please check console for details.");
            }
        });
    }


    onCreate() {
        const dialogRef = this.dialog.open(AddFunctionalReqComponent, {
            data: { isEdit: false },
            width: '600px',
            disableClose: true
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                const newRequirement = {
                    "Req ID": result.frId,
                    "Type": result.type,
                    "Requirement Description": result.ReqDescription,
                    "Acceptance Criteria": result.acceptanceCriteria,
                    // "userstoryCount": 0,
                    "jira_id": "",
                    "jira_url": ""
                };

                const targetBrId = result.br_id;

                this.appService.createFunctionalRequirement(targetBrId, newRequirement).subscribe({
                    next: (res) => {
                        alert("Requirement Created Successfully!");
                        if (this.brId) this.loadSpecificFRs(this.brId);
                        else this.loadAllFRs();
                    },
                    error: (err) => {
                        console.error("Error creating FR:", err);
                        alert(err.error?.error || "Failed to create requirement");
                    }
                });
            }
        });
    }


    onEdit() {
        if (!this.selectedRow || this.selectedRow.length === 0) {
            alert("Please select a row to edit.");
            return;
        }
        if (this.selectedRow.length > 1) {
            alert("Please select only one row to edit.");
            return;
        }

        const rawData = this.selectedRow[0];

        const dataForForm = {
            project_name: rawData.project_name,
            br_id: rawData.br_id,
            frId: rawData['Req ID'],
            type: rawData['Type'],
            reqDescription: rawData['Requirement Description'],
            acceptanceCriteria: rawData['Acceptance Criteria']
        };

        const dialogRef = this.dialog.open(AddFunctionalReqComponent, {
            data: {
                isEdit: true,
                requirementData: dataForForm
            },
            width: '600px',
            disableClose: true
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                const updatedRequirement = {
                    "Req ID": result.frId,
                    "Type": result.type,
                    "Requirement Description": result.ReqDescription,
                    "Acceptance Criteria": result.acceptanceCriteria
                };

                const targetBrId = result.br_id;

                this.appService.updateFunctionalRequirement(targetBrId, updatedRequirement).subscribe({
                    next: (res) => {
                        // alert("Requirement Updated Successfully!");
                        this.gridApi.deselectAll();
                        if (this.brId) this.loadSpecificFRs(this.brId);
                        else this.loadAllFRs();
                    },
                    error: (err) => {
                        console.error("Error updating FR:", err);
                        alert(err.error?.error || "Failed to update requirement");
                    }
                });
            }
        });
    }

    onDelete() {
        if (!this.selectedRow || this.selectedRow.length === 0) {
            alert("Please select at least one row to delete.");
            return;
        }

        const count = this.selectedRow.length;
        // if(!confirm(`Are you sure you want to delete ${count} requirement(s)?`)) {
        //     return;
        // }

        const deleteRequests: Observable<any>[] = [];

        this.selectedRow.forEach((row: any) => {
            if (row.isDetailRow) return;

            const targetBrId = row.br_id;
            const targetReqId = row['Req ID'];

            deleteRequests.push(this.appService.deleteFunctionalRequirement(targetBrId, targetReqId));
        });

        if (deleteRequests.length === 0) return;

        this.gridApi.showLoadingOverlay();

        forkJoin(deleteRequests).subscribe({
            next: (responses) => {
                this.gridApi.hideOverlay();
                // alert(`${responses.length} requirements deleted successfully.`);

                this.gridApi.deselectAll();
                this.selectedRow = [];

                if (this.brId) {
                    this.loadSpecificFRs(this.brId);
                } else {
                    this.loadAllFRs();
                }
            },
            error: (err) => {
                this.gridApi.hideOverlay();
                console.error("Error deleting requirements:", err);
                // alert("Some requirements could not be deleted. Please check console.");

                if (this.brId) this.loadSpecificFRs(this.brId);
                else this.loadAllFRs();
            }
        });
    }
    async downloadPDF() {
        if (!this.selectedRow || this.selectedRow.length === 0) {
            alert('Please select at least one FR to export');
            return;
        }

        const doc = new jsPDF();
        const margin = 10;
        const pageWidth = 180;
        let y = 20;

        this.gridApi.showLoadingOverlay();

        try {
            for (const fr of this.selectedRow) {

                const reqId = fr['Req ID'];

                if (!reqId) {
                    console.warn("Skipping row: No Req ID found", fr);
                    continue;
                }

                console.log("Calling API with DB ID:", reqId);

                // Call the specific PDF export API for this FR
                const res: any = await lastValueFrom(this.appService.getTestCasesByFR(reqId));
                const data = res.response || [];

                // FR Header
                doc.setFont("helvetica", "bold");
                doc.setFontSize(12);
                y = this.addWrappedText(doc, `FUNCTIONAL REQUIREMENT: ${reqId}`, margin, y, pageWidth);

                doc.setFont("helvetica", "normal");
                doc.setFontSize(10);
                y = this.addWrappedText(doc, `Description: ${fr['Requirement Description']}`, margin + 5, y, pageWidth - 5);
                y += 5;

                // Grouping data by User Story to make the PDF readable
                const groupedByUS = data.reduce((acc: any, item: any) => {
                    if (!acc[item.userstory]) acc[item.userstory] = { title: item.userstory_title, tcs: [] };
                    acc[item.userstory].tcs.push(item);
                    return acc;
                }, {});

                for (const usKey in groupedByUS) {
                    const us = groupedByUS[usKey];
                    doc.setFont("helvetica", "bold");
                    y = this.addWrappedText(doc, `User Story: ${usKey} - ${us.title}`, margin + 5, y, pageWidth - 5);

                    us.tcs.forEach((tc: any, index: number) => {
                        if (tc.testcases) {
                            doc.setFont("helvetica", "normal");
                            y = this.addWrappedText(doc, `  TC ${index + 1}: ${tc.testcases}`, margin + 10, y, pageWidth - 10);
                        } else {
                            y = this.addWrappedText(doc, `  (No test cases generated)`, margin + 10, y, pageWidth - 10);
                        }
                        y += 2;
                    });
                    y += 3;
                }

                doc.setDrawColor(200);
                doc.line(margin, y, 200, y);
                y += 10;
            }
            doc.save(`FR_Report_${Date.now()}.pdf`);
        } catch (error) {
            console.error("PDF Export failed", error);
            alert("Error fetching data from API.");
        } finally {
            this.gridApi.hideOverlay();
        }
    }

    /*
        async exportToExcel() {
            if (!this.selectedRow || this.selectedRow.length === 0) {
                alert('Please select rows to export');
                return;
            }
    
            this.gridApi.showLoadingOverlay();
    
            try {
                const payload = {
                    fr_list: this.selectedRow.map((row: any) => ({
                        _id: row['Req ID']
                    }))
                };
    
                console.log("Excel Payload:", payload);
    
                const res: any = await lastValueFrom(this.appService.getMultipleTestCasesByFR(payload));
                const exportData = res.response || [];
    
                if (exportData.length === 0) {
                    alert("No data found for the selected requirements.");
                    return;
                }
    
                // Map API response to Excel-friendly headers
                const excelRows = exportData.map((item: any) => ({
                    'Project': item.project,
                    'User Story ID': item.userstory,
                    'User Story Title': item.userstory_title,
                    'Test Case JIRA': item.tc_jira_key,
                    'Test Case Description': item.testcases,
                    'Test Script Description': item.testscripts,
                    'Test Script JIRA': item.ts_jira_key
                }));
    
                const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(excelRows);
                const wb: XLSX.WorkBook = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, 'Detailed Requirements');
    
                XLSX.writeFile(wb, 'FR_Test_Traceability.xlsx');
            } catch (error) {
                console.error("Excel Export failed", error);
                alert("Failed to export Excel.");
            } finally {
                this.gridApi.hideOverlay();
            }
        }
            */

    async exportToExcel() {
        if (!this.selectedRow || this.selectedRow.length === 0) {
            alert('Please select rows to export');
            return;
        }

        this.gridApi.showLoadingOverlay();

        try {
            const payload = {
                fr_list: this.selectedRow.map((row: any) => ({ _id: row['Req ID'] }))
            };

            const res: any = await lastValueFrom(this.appService.getMultipleTestCasesByFR(payload));
            const exportData = res.response || [];

            if (exportData.length === 0) {
                alert("No data found.");
                return;
            }

            // 1. Data Mapping
            const rawRows: any[] = exportData.map((item: any) => ({
                'Project': item.project || '',
                'User Story ID': item.userstory || '',
                'User Story Title': item.userstory_title || '',
                'Test Case JIRA': item.tc_jira_key || '',
                'Test Case Description': item.testcases || '',
                'Test Script Description': item.testscripts || '',
                'Test Script JIRA': item.ts_jira_key || ''
            }));

            const excelRows: any[] = JSON.parse(JSON.stringify(rawRows));
            const merges: XLSX.Range[] = [];
            const groupCols = ['Project', 'User Story ID', 'User Story Title'];
            const colKeys = Object.keys(excelRows[0]);

            // 2. Hierarchical Merge & Clear Logic
            groupCols.forEach((colKey) => {
                const colIdx = colKeys.indexOf(colKey);
                let startRow = 0;

                while (startRow < rawRows.length) {
                    let endRow = startRow;
                    const startVal = rawRows[startRow][colKey];

                    while (endRow + 1 < rawRows.length) {
                        let isMatch = true;
                        // Check parent context (all columns to the left of this one)
                        for (let p = 0; p <= colIdx; p++) {
                            if (rawRows[endRow + 1][colKeys[p]] !== rawRows[startRow][colKeys[p]]) {
                                isMatch = false;
                                break;
                            }
                        }
                        if (isMatch) endRow++; else break;
                    }

                    if (endRow > startRow) {
                        // ADD PHYSICAL MERGE (This removes the gridlines between rows)
                        merges.push({
                            s: { r: startRow + 1, c: colIdx },
                            e: { r: endRow + 1, c: colIdx }
                        });

                        // CLEAR TEXT in everything except the top cell
                        for (let r = startRow + 1; r <= endRow; r++) {
                            excelRows[r][colKey] = "";
                        }
                    }
                    startRow = endRow + 1;
                }
            });

            // 3. Create Sheet
            const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(excelRows);

            // APPLY THE MERGES
            ws['!merges'] = merges;

            // 4. Formatting
            ws['!cols'] = [
                { wch: 15 }, { wch: 20 }, { wch: 35 },
                { wch: 15 }, { wch: 50 }, { wch: 50 }, { wch: 15 }
            ];

            const wb: XLSX.WorkBook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Detailed Requirements');
            XLSX.writeFile(wb, `FR_Traceability_${Date.now()}.xlsx`);

        } catch (error) {
            console.error("Export failed", error);
        } finally {
            this.gridApi.hideOverlay();
        }
    }

    // Reuse the helper from Business Req
    addWrappedText(doc: any, text: string, x: number, y: number, width: number): number {
        const textLines = doc.splitTextToSize(text || '', width);
        const lineHeight = 7;
        textLines.forEach((line: string) => {
            if (y > 280) { doc.addPage(); y = 20; }
            doc.text(line, x, y);
            y += lineHeight;
        });
        return y;
    }
}

