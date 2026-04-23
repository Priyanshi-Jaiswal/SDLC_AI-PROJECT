import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddChildItemDialogComponent } from './add-child-item-dialog.component';

describe('AddChildItemDialogComponent', () => {
  let component: AddChildItemDialogComponent;
  let fixture: ComponentFixture<AddChildItemDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AddChildItemDialogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddChildItemDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
