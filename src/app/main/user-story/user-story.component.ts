import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, NavigationEnd } from '@angular/router';
import { AppService } from '../../app.service';
import jsPDF from 'jspdf';
import { MatDialog } from '@angular/material/dialog';
import { AddUserstoryComponent } from './add-userstory/add-userstory.component';
import { ColDef, RowSelectedEvent } from 'ag-grid-community';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-user-story',
  templateUrl: './user-story.component.html',
  styleUrls: ['./user-story.component.scss']
})

export class UserStoryComponent implements OnInit {
  selectedRow: any;
  userStories: any[] = [];
  userStoryData: any;
  projects: any;
  selectedProject: any;
  searchUserStory: any;
  path: any;
  filterProjectId: string | null = null;
  userStoryDetails: any;
  disable: any;
  excelData: any;
  isReloadNeed = false;
  rowSelection: "multiple" | "multiple" = "multiple";
  isFilteredView: boolean = false; 
  filteredReqId: string = '';
  frId: string | null = null;

  private jiraBaseUrl = 'https://iotpegenai.atlassian.net/browse/';

  colDefs: ColDef[] = [
    { field: "select", headerName: "", checkboxSelection: true, headerCheckboxSelection: true, flex: 1 },
    { field: "projectname", headerName: "Project Name", filter: 'agTextColumnFilter', flex: 2 },
    { field: "jiraid", headerName: "JIRA ID", filter: 'agTextColumnFilter', flex: 1.5,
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
    { field: "title", headerName: "Userstory", filter: 'agTextColumnFilter', flex: 8, editable: true },
    { field: "testcasecount", headerName: "Testcase Count", filter: 'agTextColumnFilter', flex: 2,
      cellStyle: {cursor: 'pointer'}
    }
  ];
  paginationPageSizeSelector = [5, 10, 20, 50, 100, 200];

  constructor(private appService: AppService, private router: Router, private route: ActivatedRoute, private dialog: MatDialog) { 

  }

  ngOnInit() {
    this.getProjectData();
    this.route.queryParams.subscribe(params => {
      this.path = params['path'];
      this.frId = params['frId'];
      this.filterProjectId = params['filterId'];
    });

    if (this.frId) {
      // Case 1: Navigated from FR Page -> Show only specific stories for that FR
      this.isReloadNeed = true;
      this.loadStoriesByFR(this.frId);
    } 
    else if (this.filterProjectId) {
      // 💡 NEW Case 2: Navigated from Projects Page (Workaround for 500 Error)
      // We load ALL stories, but pass the ID to filter them in the browser
      this.isReloadNeed = true;
      this.loadAllUserStories(this.filterProjectId);
    }
    else if (this.path) {
      // Case 2: Navigated from Tree -> Show Project stories
      this.isReloadNeed = true;
      this.getUserStoryForProject(this.path);
    } 
    else {
      // Case 3: Clicked Nav Menu / Default -> Show ALL stories
      this.isReloadNeed = false;
      this.loadAllUserStories();
    }

    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        if (event.urlAfterRedirects.endsWith('/userStory') && this.isReloadNeed) {
          this.isReloadNeed = false;
          // this.ngOnInit();
          // this.loadAllUserStories();
          if(this.filterProjectId) this.loadAllUserStories(this.filterProjectId);
          else this.loadAllUserStories();
        }
      }
    });
  }

  onCellClicked(event: any) { // Type: CellClickedEvent
    if (event.colDef.field === 'testcasecount') {
        
        // We need the User Story unique ID to filter Test Cases
        // Depending on your DB, this might be '_id' or 'id'
        const usId = event.data._id || event.data.id;

        if (usId) {
            console.log(`Testcase Count clicked for US ${usId}, navigating...`);
            
            // Navigate to Test Case page with query param
            this.router.navigate(['/testcase'], {
                queryParams: { usId: usId }
            });
        }
    }
}


  loadStoriesByFR(reqId: string) {
    this.appService.getUserStoriesByFR(reqId).subscribe({
      next: (result: any) => {
        // Check both formats to be safe
        if (Array.isArray(result)) {
          console.log("Fetched userstories for", reqId, "is :", result);
            this.userStories = result;
        } else {
            this.userStories = result.response || [];
        }
      },
      error: (err) => console.error(err)
    });
  }

  loadAllUserStories(filterId: string | null = null) {
    // console.log("Fetching all user stories..."); 
    this.appService.getAllUserStories().subscribe({
      next: (result: any) => {
        let allData = [];

        // Normalize response
        if (Array.isArray(result)) {
           allData = result;
        } else if (result && Array.isArray(result.response)) {
           allData = result.response;
        } else {
           console.warn("Unexpected API response format:", result);
           allData = [];
        }

        // 💡 NEW: Apply Client-Side Filtering if filterId exists
        if (filterId) {
            this.userStories = allData.filter((story: any) => {
                // Check common field names for Project ID
                return story.project === filterId || 
                       story.project_id === filterId || 
                       story.projectId === filterId ||
                       (story.project && story.project._id === filterId);
            });
            console.log(`Filtered ${allData.length} stories down to ${this.userStories.length} for project ${filterId}`);
        } else {
            this.userStories = allData;
        }
        
        // Force grid refresh
        this.userStories = [...this.userStories]; 
      },
      error: (err) => {
        console.error("Error loading all user stories:", err);
      }
    });
  }

  getUserStoryForProject(project: any) {
    this.appService.getUserStoryForProject(project).subscribe({
      next: (result: any) => {
        console.log("Fetched userstories for", project, "is :", result);
         this.userStories = result["response"] || [];
      },
      error: (err) => console.error(err)
    });
  }

  getUserStory() {
    this.appService.getUserStory().subscribe((result: any) => {
      this.userStories = result["response"];
    });
  }

  onRowSelected(event: RowSelectedEvent) {
    const selectedNodes = event.api.getSelectedNodes();
    this.selectedRow = selectedNodes.map(node => node.data);
  }

  onLoadClick() {
    if (this.selectedRow.length == 1) {
      const selectedRow = this.selectedRow[0];
      this.appService.loadUserStory(selectedRow._id).subscribe(result => {
        this.userStoryData = result;
        if (this.userStoryData['response'].length == 0) {
          const obj = {
            "userstory_id": selectedRow._id,
            "userstory": selectedRow.title,
            "project": selectedRow.project,
            "jiraid": selectedRow.jiraid,
            "isData": false
          }
          this.openTestCaseManagement(obj);
        } else {
          const obj = {
            "userstory_id": selectedRow._id,
            "userstory": selectedRow.title,
            "data": this.userStoryData,
            "project": selectedRow.project,
            "jiraid": selectedRow.jiraid,
            "isData": true
          }
          this.openTestCaseManagement(obj);
        }
      })
    } else if (this.selectedRow.length > 1) {
      alert("Please select a single project to load")
    } else {
      alert("Please select a project to load")
    }
  }

  getProjectData() {
    this.appService.getProjectData().subscribe((result: any) => {
      this.projects = result["response"];
    })
  }

  openTestCaseManagement(data: any) {
    this.appService.userStoryDataShowEvent(data);
    const path = "fromUserStory";
    this.router.navigate(['/testCaseManagement'], { queryParams: { path } });
  }


  onDelete() {
    if (this.selectedRow && this.selectedRow.length > 0) {
      // if(!confirm(`Are you sure you want to delete ${this.selectedRow.length} user stories?`)) return;

      this.selectedRow.forEach((element: any) => {
        this.appService.deleteUserStory(element._id).subscribe(() => {
             // Refresh the list based on current view
             if (this.path) this.getUserStoryForProject(this.path);
             else if (this.frId) this.loadStoriesByFR(this.frId);
             else this.loadAllUserStories();
        });
      });
      // Clear selection
      this.selectedRow = [];
    } else {
      alert("Please select a user story to delete");
    }
  }

  onNavigateFromSideMenu() {
    if (!this.route.snapshot.queryParams['path']) {
      // this.userStories = null;
      this.userStories = [];
      this.ngOnInit();
    }
  }


  onCreate() {
    const dialogRef = this.dialog.open(AddUserstoryComponent, {
      data: { isEdit: false },
      width: '800px',
      disableClose: true // Prevents closing by clicking outside
    });
    
    dialogRef.afterClosed().subscribe(payload => {
      // payload comes directly from the Dialog's onSubmit now
      if (payload && payload.project) {
        
        // Call API
        this.appService.createUserStory(payload).subscribe({
            next: (res) => {
                alert("User Story Created Successfully!");
                this.loadAllUserStories(); // Refresh list
            },
            error: (err) => {
                console.error(err);
                alert("Failed to create story: " + (err.error?.error || "Unknown Error"));
            }
        });
      }
    });
  }

  onEdit() {
    if (this.selectedRow && this.selectedRow.length === 1) {
       const selectedStory = this.selectedRow[0];
       
       const dialogRef = this.dialog.open(AddUserstoryComponent, {
         data: { 
            isEdit: true, 
            userStoryData: selectedStory, 
            jiraid: selectedStory.jiraid 
         },
         width: '800px',
         disableClose: true
       });

       dialogRef.afterClosed().subscribe(payload => {
           if(payload) {
               // Backend Update API: /api/userstory/<user>/<usid>
               // Note: Backend ignores project/epic updates, which is fine.
               
               this.appService.updateUserStory(payload, selectedStory._id).subscribe({
                   next: () => {
                       alert("User Story Updated Successfully");
                       // Refresh based on current view context
                       if (this.path) this.getUserStoryForProject(this.path);
                       else if (this.frId) this.loadStoriesByFR(this.frId);
                       else this.loadAllUserStories();
                   },
                   error: (err) => {
                       console.error(err);
                       alert("Failed to update: " + (err.error?.error || "Unknown Error"));
                   }
               });
           }
       });
    } else {
       alert("Please select exactly one user story to edit");
    }
  }
  
  downloadPDF() {
    if (this.selectedRow && this.selectedRow.length > 0) {
      const doc = new jsPDF();
      const title = `Userstories`;
      doc.setFontSize(10);
      let y = 25;

      // Create an array of promises for all the user story details requests
      const requests = this.selectedRow.map((element: any) => {
        return this.appService.loadUserStory(element._id).toPromise().then((result: any) => {
          const userStoryDetails = result["response"];
          userStoryDetails.forEach((ele: any) => {
            const formattedData = this.formatJsonData(ele, element.title, element.projectname);
            formattedData.forEach(line => {
              if (y > 280) {
                doc.addPage();
                y = 10;
              }
              doc.text(line, 15, y, { maxWidth: 180 });
              y += 8;
            }); 
          });
        });
      });

      // Wait for all requests to complete
      Promise.all(requests).then(() => {
        doc.save(`${title}.pdf`);
      }).catch(error => {
        console.error('Error generating PDF:', error);
        alert('There was an error generating the PDF.');
      });

    } else {
      alert('Please select at least one user story to download as PDF');
    }
  }

  formatJsonData(data: any, userstory: any, project: any): string[] {
    const formatted: string[] = [];
    formatted.push(`User Story: ${userstory}`);
    formatted.push(`Project Name: ${project}`);
    formatted.push(`Test Cases:`);
    formatted.push(`    TC JIRA: ${data.tc_jira}`);
    formatted.push(`    Testcase:`);
    const testcases = data.testcase.split("\n")
    testcases.forEach((tc: any) => {
      formatted.push(`    ${tc}`);
    });

    formatted.push(`Test Scripts:`);
    formatted.push(`    TS JIRA: ${data.ts_jira}`);
    formatted.push(`    Language: ${data.language}`);
    formatted.push(`    Testscript:`);
    const testscripts = data.testscript.split("\n")
    testscripts.forEach((ts: any) => {
      formatted.push(`    ${ts}`);
    });

    formatted.push(`\n\n\n\n---------------------------\n\n\n\n`);
    return formatted;
  }

  exportToExcel() {
    if (this.selectedRow && this.selectedRow.length > 0) {
      const obj = {
        "userstories": this.selectedRow
      }
      this.appService.getMultipleUserstory(obj).subscribe((result: any) => {
        console.log('Result:', result);
        console.log('Is Array:', Array.isArray(result['response']));

        this.excelData = result['response'];
        const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.excelData);
        const wb: XLSX.WorkBook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'User Stories');

        // Export to file
        XLSX.writeFile(wb, 'user_stories.xlsx');
      })

    } else {
      alert('No user stories available to export');
    }
  }
}

