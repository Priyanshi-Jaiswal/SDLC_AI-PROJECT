import { Component, OnInit } from '@angular/core';
import { AppService } from '../../app.service';
import { MatDialog } from '@angular/material/dialog';
import { AddOrEditProjectComponent } from './add-or-edit-project/add-or-edit-project.component';
import { Router } from '@angular/router';
import jsPDF from 'jspdf';
import { ColDef, RowSelectedEvent } from 'ag-grid-community';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-projects',
  templateUrl: './projects.component.html',
  styleUrls: ['./projects.component.scss']
})

export class ProjectsComponent implements OnInit {
  selectedRow: any;
  projectData: any;
  searchProject: any;
  rowSelection: "multiple" | "multiple" = "multiple";
  colDefs: ColDef[] = [
    { field: "select", headerName: "", checkboxSelection: true, headerCheckboxSelection: true, flex: 1 },
    { field: "title", headerName: "Project Name", filter: 'agTextColumnFilter', flex: 3 },
    { field: "jiraprojectName", headerName: "Jira Project", filter: 'agTextColumnFilter', flex: 3 },
    { field: "description", headerName: "Description", filter: 'agTextColumnFilter', flex: 3 },
    { field: "userstorycount", headerName: "Userstory Count", filter: 'agTextColumnFilter', flex: 3,
      cellRenderer: this.userStoryCountRenderer.bind(this)
    },
    {
      field: "documentcount", headerName: "Document Count", filter: 'agTextColumnFilter', flex: 3,
      cellRenderer: this.documentCountRenderer.bind(this)
    }
  ];
  paginationPageSizeSelector = [5, 10, 20, 50, 100, 200];

  constructor(private appService: AppService, private dialog: MatDialog, private router: Router) { }

  ngOnInit() {
    this.getProjectData();
  }

  // getProjectData() {
  //   this.appService.getProjectData().subscribe((result: any) => {
  //     this.projectData = result["response"];
  //   })
  // }


  getProjectData() {
    this.appService.getProjectData().subscribe({
      next: (result: any) => {
        this.projectData = result["response"];
        // console.log("Projects loaded:", this.projectData);
      },
      error: (err) => {
        console.error("Error loading projects:", err);
      }
    });
  }

  onRowSelected(event: RowSelectedEvent) {
    const selectedNodes = event.api.getSelectedNodes();
    this.selectedRow = selectedNodes.map(node => node.data);
  }

  userStoryCountRenderer(params: any) {
    // Check if the count is a valid number
    if (params.value === undefined || params.value === null) {
      return null;
    }

    // console.log("AVAILABLE DATA:", params.data);

    // Get data from the row
    const projectId = params.data._id;
    const projectTitle = params.data.title;
    const count = params.value;

    // Create the link element
    const anchor = document.createElement('a');
    anchor.innerText = count;
    anchor.style.cursor = 'pointer';
    
    // Optional: Add styling to make it look clickable (blue/underline)
    // anchor.style.color = '#007bff'; 
    // anchor.style.textDecoration = 'underline'; 

    // Handle the click event
    anchor.addEventListener('click', () => {
      this.router.navigate(['/userStory'], {
        queryParams: {
          filterId: projectId,       // Using 'path' to match your existing logic
          projectTitle: projectTitle 
        }
      });
    });

    return anchor;
  }

  documentCountRenderer(params: any) {
    // Check if the count is a valid number to avoid rendering a link for null/undefined
    if (params.value === undefined || params.value === null) {
      return null;
    }

    // Get the project ID and Title from the row data
    const projectId = params.data._id;
    // 💡 MODIFICATION: Get the project title
    const projectTitle = params.data.title;
    const documentCount = params.value;

    // Create an anchor element for the hyperlink
    const anchor = document.createElement('a');
    anchor.innerText = documentCount;
    anchor.style.cursor = 'pointer'; // Make it look like a link

    // Use the Angular Router to navigate when clicked
    anchor.addEventListener('click', () => {
      // 💡 MODIFICATION: Pass the projectTitle along with the projectId
      this.router.navigate(['/fileUpload'], {
        queryParams: {
          projectId: projectId,
          projectTitle: projectTitle // Pass the name/title
        }
      });
    });

    return anchor;
  }

  onAdd() {
    const dialogRef = this.dialog.open(AddOrEditProjectComponent, {
      data: false
    })
    dialogRef.afterClosed().subscribe(res => {
      // 1. Check if 'res' exists (User might have clicked Cancel)
      if (res) {
      const obj = {
        "title": res.projectName,
        "description": res.projectDescription,
        "jiraProjectKey": res.jiraProject.key,
        "jiraProjectName": res.jiraProject.name
      }
      // this.appService.createProject(obj).subscribe(result => {
      //   this.getProjectData();
      // })

      this.appService.createProject(obj).subscribe({
        next: (result) => {
          console.log("Project created successfully");
          // 4. REFRESH THE LIST
          this.getProjectData();
        },
        error: (err) => {
          console.error("Error creating project:", err);
          // Optional: Show an alert here if needed
          // alert("Failed to create project. See console for details.");
          
          // Even if it failed partially (like the Jira 500 error), 
          // the project might still be in DB, so let's refresh anyway:
          this.getProjectData(); 
        }
      });
    }
    });
  }

  onEdit() {
    // 💡 FIX 1: Ensure exactly one row is selected for editing
    if (this.selectedRow && this.selectedRow.length === 1) {
      const dialogRef = this.dialog.open(AddOrEditProjectComponent, {
        data: this.selectedRow[0] // Pass only the single selected project object
      })
      dialogRef.afterClosed().subscribe(res => {
        if (res) {
          const obj = {
            // Map form control names (res.projectName) to backend fields (title)
            "title": res.projectName,
            "description": res.projectDescription,
            // Jira project is an object from the dropdown
            "jiraProjectKey": res.jiraProject.key,
            "jiraProjectName": res.jiraProject.name
          }
          // Use the _id of the single selected project
          // this.appService.updateProject(obj, this.selectedRow[0]._id).subscribe(() => {
          //   this.getProjectData();
          // })

          this.appService.updateProject(obj, this.selectedRow[0]._id).subscribe({
            next: () => {
              this.getProjectData();
              // Clear selection after edit to prevent stale data issues
              this.selectedRow = []; 
            },
            error: (err) => {
              console.error("Error updating project:", err);
            }
          });
        }
      })
    } else if (this.selectedRow && this.selectedRow.length > 1) {
      alert("Please select only one project to edit");
    } else {
      alert("Please select a project to edit")
    }
  }

  onDelete() {
    if (this.selectedRow) {
      this.selectedRow.forEach((element: any) => {
        this.appService.deleteProject(element._id).subscribe(result => {
          this.getProjectData();
        });
      });
    } else {
      alert("Please select a project to delete")
    }
  }

  openUserStory() {
    if (this.selectedRow.length == 1) {
      const path = this.selectedRow[0]._id;
      this.router.navigate(['/userStory'], { queryParams: { path } });
    } else if (this.selectedRow.length > 1) {
      alert("Please select a single project to load")
    } else {
      alert("Please select a project to load")
    }
  }

  downloadPDF() {
    if (this.selectedRow && this.selectedRow.length > 0) {
      const doc = new jsPDF();
      const title = `Projects`;
      doc.setFontSize(10);
      let y = 25;

      // Create an array of promises for all the user story details requests
      const requests = this.selectedRow.map((element: any) => {
        return this.appService.loadProjectDetails(element._id).toPromise().then((result: any) => {
          const projectDetails = result["response"];
          console.log(projectDetails);
          projectDetails.forEach((ele: any) => {
            const formattedData = this.formatJsonData(ele);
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
      alert('Please select a project to download as PDF');
    }
  }

  formatJsonData(data: any): string[] {
    const formatted: string[] = [];
    formatted.push(`Project Name: ${data.projectName}`);
    formatted.push(`Description: ${data.description}`);
    formatted.push(`User Story: ${data.userstory}`);

    formatted.push(`Test Cases:`);
    data.testcases.forEach((testcase: any, index: any) => {
      formatted.push(`    ${index + 1}. TC JIRA: ${testcase.tc_jira}`);
      const testcases = testcase.testcase.split("\n")
      testcases.forEach((tc: any) => {
        formatted.push(`    ${tc}`);
      });
    });

    formatted.push(`Test Scripts:`);
    data.testscripts.forEach((testscript: any, index: any) => {
      formatted.push(`    ${index + 1}. TS JIRA: ${testscript.ts_jira}`);
      formatted.push(`    Language: ${testscript.language}`);
      const testscripts = testscript.testscript.split("\n")
      testscripts.forEach((ts: any) => {
        formatted.push(`    ${ts}`);
      });
    });

    formatted.push(`\n\n\n\n---------------------------\n\n\n\n`);
    return formatted;
  }

  exportToExcel() {
    if (this.selectedRow && this.selectedRow.length > 0) {
      const obj = {
        "projects": this.selectedRow
      }
      this.appService.getProjectdata(obj).subscribe((result: any) => {
        const data = result['response']
        const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
        const wb: XLSX.WorkBook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Projects');

        // Export to file
        XLSX.writeFile(wb, 'projects.xlsx');
      })
    } else {
      alert('No projects available to export');
    }
  }
}