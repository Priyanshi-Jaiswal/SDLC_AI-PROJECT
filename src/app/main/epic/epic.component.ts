import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, NavigationEnd } from '@angular/router';
import { AppService } from '../../app.service';
import jsPDF from 'jspdf';
import { MatDialog } from '@angular/material/dialog';
import { AddEpicComponent } from './add-epic/add-epic.component';
import { ColDef, RowSelectedEvent } from 'ag-grid-community';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-epic',
  templateUrl: './epic.component.html',
  styleUrls: ['./epic.component.scss']
})

export class EpicComponent implements OnInit {
  selectedRow: any;
  userStories: any; 
  userStoryData: any;
  projects: any;
  selectedProject: any;
  searchUserStory: any;
  path: any; 
  userStoryDetails: any;
  disable: any;
  excelData: any;
  isReloadNeed = false;
  rowSelection: "multiple" | "multiple" = "multiple";
  
  currentUserId: string = ''; 
  private jiraBaseUrl = 'https://iotpegenai.atlassian.net/browse/';

  colDefs: ColDef[] = [
    { field: "select", headerName: "", checkboxSelection: true, headerCheckboxSelection: true, flex: 1 },
    { field: "projectname", headerName: "Project Name", filter: 'agTextColumnFilter', flex: 2 },
    { field: "jiraid", headerName: "Epic ID", filter: 'agTextColumnFilter', flex: 1.5,
      cellRenderer: (params: any) => {
        if (params.value) {
            const jiraLink = this.jiraBaseUrl + params.value;
            return `<a href="${jiraLink}" target="_blank" style="color: black; text-decoration: none; cursor: pointer;">${params.value}</a>`;
        }
        return params.value || '';
    }
  },
    { field: "title", headerName: "Epic", filter: 'agTextColumnFilter', flex: 8, editable: true },
    { field: "userstorycount", headerName: "UserStory Count", filter: 'agTextColumnFilter', flex: 2 }
  ];
  paginationPageSizeSelector = [5, 10, 20, 50, 100, 200];

  constructor(private appService: AppService, private router: Router, private route: ActivatedRoute, private dialog: MatDialog) { }

  ngOnInit() {
    this.currentUserId = this.appService.getUser();
    this.getProjectData();
    this.route.queryParams.subscribe(params => {
      this.path = params['path'];
    });
    if (this.path) {
      this.isReloadNeed = true;
      // API call: GET /api/epic/<prj>/<user>
      this.getEpicsForProject(this.path); 
    } else {
      this.isReloadNeed = false;
      // API call: GET /api/epic/<user>
      this.getEpics(); 
    }

    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        if (event.urlAfterRedirects.endsWith('/userStory') && this.isReloadNeed) {
          this.isReloadNeed = false;
          this.ngOnInit();
        }
      }
    });
  }

  // Corresponds to backend route: GET /api/epic/<user>
  getEpics() {
    this.appService.getEpics().subscribe((result: any) => {
      this.userStories = result["response"];
    });
  }

  // Corresponds to backend route: GET /api/epic/<prj>/<user>
  getEpicsForProject(project: any) {
    this.appService.getEpicsForProject(project).subscribe((result: any) => {
      this.userStories = result["response"];
    });
  }

  onRowSelected(event: RowSelectedEvent) {
    const selectedNodes = event.api.getSelectedNodes();
    this.selectedRow = selectedNodes.map(node => node.data);
  }

  onLoadClick() {
    if (this.selectedRow && this.selectedRow.length == 1) {
      const selectedRow = this.selectedRow[0];
      
      // Keeping original loadUserStory call as the associated backend is not provided.
      this.appService.loadUserStory(selectedRow._id).subscribe(result => {
        this.userStoryData = result;
        const isData = this.userStoryData['response'].length > 0;
        
        const obj = {
          "userstory_id": selectedRow._id,
          "userstory": selectedRow.title, // Epic Title
          "data": this.userStoryData,
          "project": selectedRow.project,
          "jiraid": selectedRow.jiraid,
          "isData": isData
        }
        this.openTestCaseManagement(obj);
      }, error => {
        console.error("Error loading associated data:", error);
        alert("Failed to load associated data. See console.");
      });
    } else if (this.selectedRow && this.selectedRow.length > 1) {
      alert("Please select a single epic to load.")
    } else {
      alert("Please select an epic to load.")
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

  // Corresponds to backend route: DELETE /api/epic/<user>/<eid>
  onDelete() {
    if (this.selectedRow && this.selectedRow.length > 0) {
      if (confirm(`Are you sure you want to delete the selected ${this.selectedRow.length} epic(s) and all associated user stories?`)) {
        const deletePromises = this.selectedRow.map((element: any) => {
          return new Promise<void>((resolve, reject) => {
            this.appService.deleteEpic(element._id).subscribe({
              next: () => resolve(),
              error: (err) => reject(err)
            });
          });
        });

        Promise.all(deletePromises)
          .then(() => {
            alert("Selected epic(s) and associated user stories deleted successfully.");
            this.getEpics(); // Refresh the list
            this.selectedRow = null;
          })
          .catch(() => {
            alert("One or more epics failed to delete. Check console for details.");
            this.getEpics(); 
          });
      }
    } else {
      alert("Please select an epic to delete")
    }
  }

  // Corresponds to backend route: POST /api/epic/<user>
  onCreate() {
    const dialogRef = this.dialog.open(AddEpicComponent, {
      data: false // Not in edit mode
    })
    dialogRef.afterClosed().subscribe(res => {
      // Check if the dialog was closed with data (not cancelled) and has required fields
      if (res && res.project && res.userstory) {
        
        // Use the single 'userstory' field from the dialog as the 'title' for the Epic
        const projectId = res.project._id;

        // 1. Construct the API object
        const obj = {
          "title": res.userstory, // The single line Epic text
          "project": projectId,
        };
  
        // 2. Call the create Epic API
        this.appService.createEpic(obj).subscribe({
          next: () => {
            alert('Epic created successfully!');
            this.getEpics(); // Refresh the list
          },
          error: (err) => {
            console.error('Error creating Epic:', err);
            alert('Failed to create Epic. Check console for details.');
          }
        });
      }
      else {
        console.warn("Dialog closed or required fields missing. Aborting Epic creation.");
      }
    })
  }

  // Corresponds to backend route: PUT /api/epic/<user>/<eid>
  onEdit() {
    if (this.selectedRow && this.selectedRow.length === 1) {
      const selectedStory = this.selectedRow[0]; // The Epic to edit
      
      const dialogRef = this.dialog.open(AddEpicComponent, {
        // Pass the selected story object. The dialog will use this to pre-populate.
        data: { 
          isEdit: true, 
          userStoryData: selectedStory // Contains _id, project, title (the Epic text)
        }
      });
  
      dialogRef.afterClosed().subscribe(updatedRes => {
        // Check if the dialog was closed with data and has required fields
        if (updatedRes && updatedRes.project && updatedRes.userstory) {
          
          // Use the single 'userstory' field from the dialog as the updated 'title'
          const obj = {
              "title": updatedRes.userstory, // The updated Epic text
          };
          
          const usid = selectedStory._id; // Epic ID
          
          // 2. Call the update Epic API
          this.appService.updateEpic(obj, usid).subscribe({
            next: result => {
              console.log('Epic Updated:', result);
              alert('Epic updated successfully!');
              this.getEpics(); // Refresh the list 
            },
            error: error => {
              console.error('Error updating epic:', error);
              alert('Failed to update epic. See console for details.');
            }
          });
        }
      });
    } else if (this.selectedRow && this.selectedRow.length > 1) {
      alert("Please select only one epic to edit.");
    } else {
      alert("Please select an epic to edit.");
    }
  }

  // ... (downloadPDF, formatJsonData, exportToExcel methods remain the same as they use the final data structure)
  downloadPDF() {
    if (!this.selectedRow || this.selectedRow.length === 0) {
      alert('Please select at least one epic to download as PDF');
      return;
    }

    const doc = new jsPDF();
    const title = `Epics`;
    doc.setFontSize(10);
    let y = 25;

    const requests = this.selectedRow.map((epic: any) => {
      return this.appService.loadUserStory(epic._id).toPromise().then((result: any) => {
        const userStoryDetails = result["response"];
        
        if (userStoryDetails && userStoryDetails.length > 0) {
          userStoryDetails.forEach((ele: any) => {
            const formattedData = this.formatJsonData(ele, epic.title, epic.projectname);
            formattedData.forEach(line => {
              if (y > 280) {
                doc.addPage();
                y = 10;
              }
              doc.text(line, 15, y, { maxWidth: 180 });
              y += 8;
            }); 
          });
        } else {
          if (y > 280) {
            doc.addPage();
            y = 10;
          }
          doc.text(`Epic: ${epic.title}`, 15, y, { maxWidth: 180 }); y += 8;
          doc.text(`Project Name: ${epic.projectname}`, 15, y, { maxWidth: 180 }); y += 8;
          doc.text(`No associated Test Cases or Scripts found.`, 15, y, { maxWidth: 180 }); y += 8;
          doc.text(`\n\n\n\n---------------------------\n\n\n\n`, 15, y, { maxWidth: 180 }); y += 8;
        }
      });
    });

    Promise.all(requests).then(() => {
      doc.save(`${title}.pdf`);
    }).catch(error => {
      console.error('Error generating PDF:', error);
      alert('There was an error generating the PDF.');
    });
  }

  formatJsonData(data: any, userstory: any, project: any): string[] {
    const formatted: string[] = [];
    formatted.push(`Epic: ${userstory}`);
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
        
        this.excelData = result['response'];
        const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.excelData);
        const wb: XLSX.WorkBook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Epics');

        XLSX.writeFile(wb, 'epics.xlsx');
      }, error => {
        console.error('Error exporting to Excel:', error);
        alert('Failed to export data to Excel. See console.');
      });

    } else {
      alert('No epics available to export');
    }
  }
}