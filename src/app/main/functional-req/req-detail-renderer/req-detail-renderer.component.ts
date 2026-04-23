import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';

@Component({
  selector: 'app-req-detail-renderer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './req-detail-renderer.component.html',
  styleUrl: './req-detail-renderer.component.scss'
})
export class ReqDetailRendererComponent implements ICellRendererAngularComp {
  // public params!: ICellRendererParams;
  public params!: any;

  agInit(params: ICellRendererParams): void {
    this.params = params;
  }

  refresh(params: ICellRendererParams): boolean {
    this.params = params;
    return true;
  }
}