import { Component, OnInit } from '@angular/core';
import { ColDef, RowSelectedEvent } from 'ag-grid-community';
import { ActivatedRoute, Router, NavigationEnd } from '@angular/router';
import { AppService } from '../../app.service';
import { forkJoin, Observable } from 'rxjs';

@Component({
  selector: 'app-testcase',
  templateUrl: './testcase.component.html',
  styleUrl: './testcase.component.scss'
})
export class TestcaseComponent implements OnInit{
  selectedRow: any;
  testcases: any[] = [];
  userStoryData: any;
  usId: string | null = null;
  rowSelection: "multiple" | "multiple" = "multiple";
  paginationPageSizeSelector = [5, 10, 20, 50, 100, 200];

  private jiraBaseUrl = 'https://iotpegenai.atlassian.net/browse/';

  colDefs: ColDef[] = [
    { field: "select", headerName: "", checkboxSelection: true, headerCheckboxSelection: true, flex: 1 },
    {
      field: "tc_jira_key", headerName: "Testcase ID", filter: 'agTextColumnFilter', flex: 1.5,
      cellRenderer: (params: any) => {
        if (params.value) {
          // Create the full JIRA URL: [Base URL] + [JIRA ID value]
          const jiraLink = this.jiraBaseUrl + params.value;

          // Return the HTML anchor tag
          return `<a href="${jiraLink}" target="_blank" style="color: black; text-decoration: none; cursor: pointer;">${params.value}</a>`;
        }
        return params.value || '';
      }
    },
    { field: "testcase", headerName: "Test Case", filter: 'agTextColumnFilter', flex: 8, editable: true },
    {
      field: "jirauserstoryId", headerName: "Userstory ID", filter: 'agTextColumnFilter', flex: 1.5,
      cellRenderer: (params: any) => {
        if (params.value) {
          // Create the full JIRA URL: [Base URL] + [JIRA ID value]
          const jiraLink = this.jiraBaseUrl + params.value;

          // Return the HTML anchor tag
          return `<a href="${jiraLink}" target="_blank" style="color: black; text-decoration: none; cursor: pointer;">${params.value}</a>`;
        }
        return params.value || '';
      }
    },
    { field: "projectname", headerName: "Project Name", filter: 'agTextColumnFilter', flex: 2 },
  ]

  constructor(private appService: AppService, private router: Router, private route: ActivatedRoute) {}

  ngOnInit() {
    // this.fetchTestCases();
    this.route.queryParams.subscribe(params => {
      this.usId = params['usId'];
      
      if (this.usId) {
        // If usId exists, load only relevant test cases
        this.loadTestCasesByUS(this.usId);
      } else {
        // Otherwise, load all
        this.fetchTestCases();
      }
    });
  }

  onRowSelected(event: RowSelectedEvent) {
    const selectedNodes = event.api.getSelectedNodes();
    this.selectedRow = selectedNodes.map(node => node.data);
  }

  loadTestCasesByUS(usId: string) {
    this.appService.getTestCasesByUserStory(usId).subscribe({
      next: (data: any) => {
        console.log(`Test cases for US ${usId}:`, data);
        this.testcases = data;
      },
      error: (err) => console.error("Error fetching filtered test cases:", err)
    });
  }

  fetchTestCases() {
    // This matches the new endpoint you created in Flask
    this.appService.getAllTestcases().subscribe({
      next: (data: any) => {
        console.log('Test cases fetched:', data); // Debug log to check data
        this.testcases = data;
      },
      error: (error) => {
        console.error('Error loading test cases:', error);
      }
    });
  }

  onCreate(){
    this.router.navigate(['/testCaseManagement']);
  }

  onDelete(){
    if (!this.selectedRow || this.selectedRow.length === 0) {
      alert("Please select at least one test case to delete.");
      return;
    }

    const count = this.selectedRow.length;
    if (!confirm(`Are you sure you want to delete ${count} test case(s)?`)) {
      return;
    }

    const deleteRequests: Observable<any>[] = [];

    this.selectedRow.forEach((row: any) => {
      // Assuming your test case object has _id or id field
      const tcId = row._id || row.id; 
      if (tcId) {
        deleteRequests.push(this.appService.deleteTestCase(tcId));
      }
    });

    if (deleteRequests.length === 0) return;

    // Execute all deletes
    forkJoin(deleteRequests).subscribe({
      next: (responses) => {
        alert(`${responses.length} test cases deleted successfully.`);
        this.selectedRow = []; // Clear selection
        
        // Refresh based on current view (Filtered or All)
        if (this.usId) {
          this.loadTestCasesByUS(this.usId);
        } else {
          this.fetchTestCases();
        }
      },
      error: (err) => {
        console.error("Error deleting test cases:", err);
        alert("Error deleting test cases. Check console.");
      }
    });
  }
  
  onLoadClick() {
    if (this.selectedRow && this.selectedRow.length == 1) {
      const selectedRow = this.selectedRow[0];

      // Call the new service method: loadSingleTestCase
      this.appService.loadSingleTestCase(selectedRow._id).subscribe((result: any) => {
        this.userStoryData = result;
        
        // Prepare the object to send to the Test Execution page
        // We structure this to match what the execution page expects
        const obj = {
          "userstory_id": selectedRow.userstory, // Original User Story ID from DB
          "userstory": selectedRow.title, // Display Name/Jira Key
          "data": this.userStoryData, // The API response containing the single TC
          "project": selectedRow.project,
          "isData": true // Flag to tell execution page that data is pre-loaded
        }
        
        // Navigate with data
        this.openTestCaseManagement(obj);

      }, error => {
        console.error("Error loading specific test case:", error);
        alert("Failed to load the selected test case.");
      });

    } else if (this.selectedRow && this.selectedRow.length > 1) {
      alert("Please select a single test case to load");
    } else {
      alert("Please select a test case to load");
    }
  }
   

  openTestCaseManagement(data: any) {
    this.appService.userStoryDataShowEvent(data);
    const path = "fromUserStory";
    this.router.navigate(['/testCaseManagement'], { queryParams: { path } });
  }

}
