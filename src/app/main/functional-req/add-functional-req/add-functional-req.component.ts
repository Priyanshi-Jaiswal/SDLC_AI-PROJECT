import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { AppService } from '../../../app.service';

@Component({
  selector: 'app-add-functional-req',
  templateUrl: './add-functional-req.component.html',
  styleUrl: './add-functional-req.component.scss'
})
export class AddFunctionalReqComponent {
  requirementForm!: FormGroup;
  isEditMode: boolean = this.data && this.data.isEdit;
  projects: any[] = [];
  allBusinessReqs: any[] = []; 
  filteredBrIds: any[] = [];
  requirementTypes: string[] = [
    'Functional', 
    'Security', 
    'Legal/Compliance', 
    'O&M', 
    'Billing/Charging', 
    'Performance'
  ];

  constructor(public dialogRef: MatDialogRef<AddFunctionalReqComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private appService: AppService) { }

  ngOnInit(): void {

    this.requirementForm = new FormGroup({
      "project": new FormControl("", Validators.required),
      "frId": new FormControl({ value: "", disabled: this.isEditMode }, Validators.required),
      "br_id": new FormControl("", Validators.required), 
      "title": new FormControl({ value: "", disabled: true }), 
      "type": new FormControl("", Validators.required),
      "ReqDescription": new FormControl("", Validators.required),
      "acceptanceCriteria": new FormControl("", Validators.required),
    });


    this.appService.getProjectData().subscribe((result: any) => {
      this.projects = result["response"] || [];
      this.checkAndPopulateEditData();
    });

      this.appService.getBusinessRequirements().subscribe({
        next: (data: any) => {
          this.allBusinessReqs = data;
        },
        error: (err) => console.error("Error fetching BRs:", err)
      });

      this.requirementForm.get('project')?.valueChanges.subscribe((selectedProject: any) => {
        if (selectedProject) {
          this.filteredBrIds = this.allBusinessReqs.filter(br => br.project_name === selectedProject.title);
                    if (this.requirementForm.get('br_id')?.dirty) {
              this.requirementForm.patchValue({ br_id: '', title: '' });
          }
        } else {
          this.filteredBrIds = [];
        }
      });

      this.requirementForm.get('br_id')?.valueChanges.subscribe((selectedBrId: string) => {
        const selectedBr = this.allBusinessReqs.find(br => br._id === selectedBrId);
        
        if (selectedBr) {
          this.requirementForm.patchValue({ title: selectedBr.title });
        } else {
          this.requirementForm.patchValue({ title: '' });
        }
      });

  }

  checkAndPopulateEditData(): void {
    if (this.isEditMode && this.data.requirementData && this.projects.length > 0) {
      this.populateFormForEdit(this.data.requirementData);
    }
  }

  populateFormForEdit(requirementData: any): void {
    const selectedProject = this.projects.find((p: any) => p.title === requirementData.project_name);

    if (selectedProject) {
        this.filteredBrIds = this.allBusinessReqs.filter(br => br.project_name === selectedProject.title);
    }

    this.requirementForm.patchValue({
      project: selectedProject ? selectedProject : null,
      br_id: requirementData.br_id, 
      frId: requirementData.frId,
      type: requirementData.type,
      ReqDescription: requirementData.reqDescription, 
      acceptanceCriteria: requirementData.acceptanceCriteria,
    });
  }

  onSubmit(){
    if (this.requirementForm.valid) {
      this.dialogRef.close(this.requirementForm.getRawValue());
    } else {
      this.requirementForm.markAllAsTouched(); 
    }
  }

  onClose() {
    this.dialogRef.close();
  }
}
