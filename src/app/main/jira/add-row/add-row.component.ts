import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-add-row',
  templateUrl: './add-row.component.html',
  styleUrls: ['./add-row.component.scss']
})
export class AddRowComponent implements OnInit {

  constructor(public dialogRef: MatDialogRef<AddRowComponent>, @Inject(MAT_DIALOG_DATA) public data: any) { }

  netForm!: FormGroup;
  selectedValue!: number;

  ngOnInit(): void {
    this.netForm = new FormGroup({
      "jira_url": new FormControl("", Validators.required),
      "project_id": new FormControl("", Validators.required),
      "assigned_user": new FormControl("", Validators.required),
      "login_user": new FormControl("", Validators.required),
      "password": new FormControl("", Validators.required),
      "api_token": new FormControl("", Validators.required),
    });

    if (this.data) {
      this.netForm.patchValue({
        jira_url: this.data.JIRAURL,
        project_id: this.data.PROJECTID,
        assigned_user: this.data.ASSIGNEDUSER,
        login_user: this.data.LOGINUSER,
        password: this.data.PASSWORD,
        api_token: this.data.APITOKEN,
      })
    }
  }

  onSubmit() {
    this.dialogRef.close(this.netForm.value);
  }

  onClose() {
    this.dialogRef.close();
  }
}
