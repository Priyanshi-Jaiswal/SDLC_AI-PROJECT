import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AppService } from '../../../app.service';


@Component({
  selector: 'app-add-or-edit-project',
  templateUrl: './add-or-edit-project.component.html',
  styleUrls: ['./add-or-edit-project.component.scss']
})
export class AddOrEditProjectComponent implements OnInit {

  constructor(public dialogRef: MatDialogRef<AddOrEditProjectComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private appService: AppService) { }

  projectForm!: FormGroup;
  selectedValue!: number;
  isDisable = false;
  selectedProject: any;
  projects: any;

  ngOnInit(): void {
    // this.getProjectData();
    this.projectForm = new FormGroup({
      "projectName": new FormControl("", Validators.required),
      "jiraProject": new FormControl("", Validators.required),
      "projectDescription": new FormControl("", Validators.required)      
    }); 

    if (this.data) {
      this.projectForm.patchValue({
        projectName: this.data.title,
        // jiraProject: this.data.jiraProject,
        projectDescription: this.data.description,
      })
    }
    this.getProjectData();
  }

  getProjectData() {
    this.appService.fetchJiraProject().subscribe((result: any)=> {
      this.projects = result;

      if (this.data) {
        // Assume the data passed has 'jiraProjectKey'
        const selectedJiraProject = this.projects.find(
            (project: any) => project.key === this.data.jiraProjectKey
        );

        if (selectedJiraProject) {
            // Patch the form control with the EXACT object reference from the 'projects' list
            this.projectForm.get('jiraProject')?.patchValue(selectedJiraProject);
        } else {
          // Fallback: If jiraProjectKey isn't present in selectedRow (for old data),
          // try to match by name (though key is safer).
          const selectedJiraProjectByName = this.projects.find(
              (project: any) => project.name === this.data.jiraprojectName
          );
          if (selectedJiraProjectByName) {
              this.projectForm.get('jiraProject')?.patchValue(selectedJiraProjectByName);
          }
      }
    }
    });
  }

  onProjectChange(event: any) {
    this.isDisable = false;
    this.selectedProject = event.value;
  }

  onSubmit() {
    this.dialogRef.close(this.projectForm.value);
    this.getProjectData();
  }

  onClose() {
    this.dialogRef.close();
  }

}
