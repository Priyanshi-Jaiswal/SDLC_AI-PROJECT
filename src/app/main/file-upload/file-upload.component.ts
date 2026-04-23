import { Component, OnInit, ViewChild } from '@angular/core';
import { AppService } from '../../app.service';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { ColDef, RowSelectedEvent } from 'ag-grid-community';
import { ActivatedRoute } from '@angular/router';
import { GridApi, GridReadyEvent } from 'ag-grid-community'; // Import GridApi
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-file-upload',
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.scss']
})

export class FileUploadComponent implements OnInit {
  pageSizeOptions: any = [10, 20, 30, 50];
  progress: any;
  message = '';
  isLoading!: boolean;
  tableViewData: any;
  fileToUpload!: File;
  isShowSideNav = true;
  dataSource = new MatTableDataSource<any>();
  displayedColumns: string[] = ['documentName', 'date', 'status', 'actions'];
  searchQuery: any;
  projects: any;
  isDisable = true;
  selectedProject: any;
  selectedRow: any;
  selectedProjectName: any;

  initialProjectId: string | null = null; 
  initialProjectTitle: string | null = null;

  colDefs: ColDef[] = [
    { field: "select", headerName: "Select", checkboxSelection: true, headerCheckboxSelection: true, flex: 1 },
    { field: "document", headerName: "Document Name", flex: 4 },
    { field: "projectName", headerName: "Project Name", filter: 'agTextColumnFilter', flex: 2 },
    { field: "date", headerName: "Date", filter: 'agTextColumnFilter', flex: 2 },
    { field: "status", headerName: "Status", filter: 'agTextColumnFilter', flex: 1 },
  ];
  paginationPageSizeSelector = [5, 10, 20, 50, 100, 200];
  private gridApi!: GridApi;

  constructor(private appService: AppService, private route: ActivatedRoute) { }

  @ViewChild(MatPaginator, { static: false }) paginator!: MatPaginator;

  ngOnInit() {
    this.appService.sideNavData.subscribe(res => {
      if (res === "") {
        this.isShowSideNav = true;
      }
      if (res === true) {
        this.isShowSideNav = true;
      } else if (res === false) {
        this.isShowSideNav = false;
      }
    });
    this.getTabelData();
    this.getProjectData();
    console.log(this.selectedProject);

    this.route.queryParams.subscribe(params => {
      // this.initialProjectId = params['projectId'] || null;
      this.initialProjectTitle = params['projectTitle'] || null;
      // The project data is needed to pre-select, so call getProjectData()
      this.getProjectData();
  });
  }

  getTabelData() {
    this.appService.getFileList().subscribe((result: any) => {
        // If a project is selected, filter the data
        if (this.selectedProjectName) {
            this.tableViewData = result.filter(
                (doc: any) => doc.projectName === this.selectedProjectName
            );
        } else {
            // If no project is selected initially, show all (or none, depending on preference)
            this.tableViewData = result;
        }
    });
}

  onRowSelected(event: RowSelectedEvent) {
    this.selectedRow = event.node.data;
  }

  onGridReady(params: GridReadyEvent) {
    this.gridApi = params.api;
  }

  getProjectData() {
    this.appService.getProjectData().subscribe((result: any) => {
        this.projects = result["response"];

        // 💡 PRE-SELECTION LOGIC
        if (this.initialProjectTitle) {
            // Set the selectedProjectName to the one passed in the URL
            this.selectedProjectName = this.initialProjectTitle;
            this.isDisable = false; // Enable buttons as a project is selected

            // Now that a project is selected, load/filter the documents
            this.getTabelData();
        } else {
            // If no project was passed in the URL, load all data
            this.getTabelData();
        }
    });
}
  onProjectChange(event: any) {
    this.isDisable = false;    
    this.selectedProjectName = event.value;

    this.getTabelData();
  }

  onFileSelected(event: any) {
    this.isLoading = true;
    const file: File = event.target.files[0];
    const formData: FormData = new FormData();
    formData.append('file', file);
    const projectName = this.selectedProjectName;
    this.appService.uploadFile(formData, projectName).subscribe(() => {
      this.isLoading = false;
      this.getTabelData();
      this.isDisable = true;
    })
  }

  delete() {
    const selectedRows = this.gridApi.getSelectedRows();

    // If nothing is selected, do nothing (silent return)
    if (!selectedRows || selectedRows.length === 0) {
      return;
    }

    this.isLoading = true;

    // Create an array of delete observables
    const deleteRequests = selectedRows.map(row => 
      this.appService.deleteFile(row.projectName, row.document)
    );

    // Execute all deletes in parallel
    forkJoin(deleteRequests).subscribe({
      next: () => {
        this.isLoading = false;
        this.getTabelData(); // Refresh table
        this.gridApi.deselectAll(); // Clear selection
        this.selectedRow = null;
      },
      error: (error) => {
        console.error('Error during deletion:', error);
        this.isLoading = false;
        this.getTabelData(); // Refresh table to ensure UI matches Backend state
      }
    });
  }

  chunked() {    
    if(this.selectedRow) {
      this.isLoading = true;
      this.appService.runIngest(this.selectedRow.projectName, this.selectedRow.document).subscribe(() => {
        this.getTabelData();
        this.isLoading = false;
      });
    } else {
      alert("Please select document to ingest")
    }
  }

  generateReq() {
    // 1. Check if a document is selected in the grid
    if (this.selectedRow) {
      const projectName = this.selectedRow.projectName;
      const fileName = this.selectedRow.document;
  
      this.isLoading = true;
      this.message = "Extracting requirements and syncing with Jira...";
  
      // 2. Call the service
      this.appService.generateRequirements(projectName, fileName).subscribe({
        next: (response: any) => {
          this.isLoading = false;
          alert(`Success: ${response.message}`);
          console.log("Extracted IDs:", response.br_ids);
          
          // Optional: Refresh table if status changes
          this.getTabelData(); 
        },
        error: (err) => {
          this.isLoading = false;
          this.message = "";
          console.error("Extraction failed", err);
          alert(err.error?.error || "An error occurred during requirement generation.");
        }
      });
    } else {
      alert("Please select a document from the table first.");
    }
  }

  download() {
    if(this.selectedRow) {
      this.appService.downloadFile(this.selectedRow.projectName, this.selectedRow.document).subscribe({
        next: (blob) => {
          if (blob.size > 0) {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = this.selectedRow.document;
            link.click();
          } else {
            console.error('Received empty file');
          }
        },
        error: (error) => {
          console.error('Error downloading file:', error);
        }
      });
    } else {
      alert("Please select a document to download")
    }    
  }
}
