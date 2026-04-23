import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { AppService } from '../../../app.service';

@Component({
  selector: 'app-add-testbed',
  templateUrl: './add-testbed.component.html',
  styleUrls: ['./add-testbed.component.scss']
})

export class AddTestbedComponent implements OnInit {
  testbedForm!: FormGroup;
  devices: any;

  constructor(public dialogRef: MatDialogRef<AddTestbedComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private appService: AppService) { }

  ngOnInit() {
    this.testbedForm = new FormGroup({
      "name": new FormControl("", Validators.required),
      "description": new FormControl("", Validators.required),
      "devicetype": new FormControl("", Validators.required),
      "hostname": new FormControl("", Validators.required),
      "port": new FormControl("", Validators.required),
      "username": new FormControl("", Validators.required),
      "password": new FormControl("", Validators.required),
      "healthCheckScript": new FormControl("", Validators.required)
    });

    if (this.data) {
      this.testbedForm.patchValue({
        name: this.data.name,
        description: this.data.description,
        devicetype: this.data.devicetype,
        hostname: this.data.hostname,
        port: this.data.port,
        username: this.data.username,
        password: this.data.password,
        healthCheckScript: this.data.healthCheckScript
      })
    }

    this.getDevices();
  }

  getDevices() {
    this.appService.getDevices().subscribe((result: any) => {
      this.devices = result[0]['devices'];
      console.log(this.devices);

    })
  }

  onSubmit() {
    this.dialogRef.close(this.testbedForm.value);
  }

  onClose() {
    this.dialogRef.close();
  }
}
