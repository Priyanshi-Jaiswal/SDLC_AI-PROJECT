import { Component, OnInit } from '@angular/core';
import { ColDef, RowSelectedEvent } from 'ag-grid-community';
import { AppService } from '../../app.service';
import { MatDialog } from '@angular/material/dialog';
import { AddTestbedComponent } from './add-testbed/add-testbed.component';

@Component({
  selector: 'app-testbed',
  templateUrl: './testbed.component.html',
  styleUrl: './testbed.component.scss'
})

export class TestbedComponent implements OnInit {
  selectedDevice: any;
  selectedRow: any;
  testbedData: any;
  paginationPageSizeSelector = [5, 10, 20, 50, 100, 200];

  colDefs: ColDef[] = [
    { field: "select", headerName: "Select", checkboxSelection: true, headerCheckboxSelection: true, flex: 1.5 },
    { field: "name", headerName: "Name", filter: 'agTextColumnFilter', flex: 3 },
    { field: "description", headerName: "Description", filter: 'agTextColumnFilter', flex: 3 },
    { field: "devicetype", headerName: "Device Type", filter: 'agTextColumnFilter', flex: 3 },
    { field: "hostname", headerName: "Hostname", filter: 'agTextColumnFilter', flex: 3 },
    { field: "port", headerName: "Port", filter: 'agTextColumnFilter', flex: 3 },
    { field: "username", headerName: "Username", filter: 'agTextColumnFilter', flex: 3 },
    { field: "password", headerName: "Password", filter: 'agTextColumnFilter', flex: 3, valueGetter: () => '*********' },
    { field: "ping_status", headerName: "Ping Status", filter: 'agTextColumnFilter', flex: 3 },
    { field: "health_status", headerName: "Health Status", filter: 'agTextColumnFilter', flex: 3 }
  ];

  constructor(private appService: AppService, private dialog: MatDialog) { }

  ngOnInit() {
    this.getTestbedData();
  }

  getTestbedData() {
    this.appService.getTestbedData().subscribe((res: any) => {
      this.testbedData = res;
    })
  }

  onAdd() {
    const dialogRef = this.dialog.open(AddTestbedComponent, {
      data: false
    })
    dialogRef.afterClosed().subscribe(res => {
      if (res) {
        console.log(res);
        const obj = {
          "name": res.name,
          "description": res.description,
          "devicetype": res.devicetype,
          "hostname": res.hostname,
          "port": res.port,
          "username": res.username,
          "password": res.password,
          "healthCheckScript": res.healthCheckScript
        }
        console.log(obj);
        this.appService.addTestbedData(obj).subscribe(() => {
          this.getTestbedData();
        })
      }
    })
  }

  onEdit() {
    if (this.selectedRow) {
      const dialogRef = this.dialog.open(AddTestbedComponent, {
        data: this.selectedRow
      })
      dialogRef.afterClosed().subscribe(res => {
        if (res) {
          const obj = {
            "name": res.name,
            "description": res.description,
            "devicetype": res.devicetype,
            "hostname": res.hostname,
            "port": res.port,
            "username": res.username,
            "password": res.password,
            "healthCheckScript": res.healthCheckScript,
            "health_status": this.selectedRow.health_status,
            "ping_status": this.selectedRow.ping_status
          }
          this.appService.updateTestbedData(obj, this.selectedRow._id).subscribe(() => {
            this.getTestbedData();
          })
        }
      })
    } else {
      alert("Please select row to delete")
    }
  }

  onDelete() {
    if (this.selectedRow) {
      this.appService.deleteTestbedData(this.selectedRow._id).subscribe(() => {
        this.getTestbedData();
      })
    } else {
      alert("Please select row to delete")
    }
  }

  onRowSelected(event: RowSelectedEvent) {
    this.selectedRow = event.node.data;
  }
}
