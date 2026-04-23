import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddTestbedComponent } from './add-testbed.component';

describe('AddTestbedComponent', () => {
  let component: AddTestbedComponent;
  let fixture: ComponentFixture<AddTestbedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AddTestbedComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddTestbedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
