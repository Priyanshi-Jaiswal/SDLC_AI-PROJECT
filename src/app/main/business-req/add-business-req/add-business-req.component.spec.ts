import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddBusinessReqComponent } from './add-business-req.component';

describe('AddBusinessReqComponent', () => {
  let component: AddBusinessReqComponent;
  let fixture: ComponentFixture<AddBusinessReqComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AddBusinessReqComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddBusinessReqComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
